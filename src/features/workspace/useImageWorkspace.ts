import { ACCEPTED_EXTENSIONS } from '@/constants/workspace'
import { formatBytes } from '@/lib/formatBytes'
import {
	canUseNativeRuntime,
	checkUpdate,
	getRuntimeStatus,
	installExplorerIntegration,
	installImagemagick,
	resizeBatch,
	scanInputPaths,
	type NativeImageFile,
} from '@/services/tauriCommands'
import type {
	QueueItem,
	QueueSource,
	ResizeSettings,
	RuntimeStatus,
	UpdateStatus,
} from '@/types/workspace'
import { useCallback, useEffect, useMemo, useState } from 'react'

const INITIAL_SETTINGS: ResizeSettings = {
	width: 512,
	height: 512,
	suffix: '_512x',
	outputMode: 'copy',
	fitMode: 'width',
	processingMode: 'resize',
	outputFormat: 'original',
}

const INITIAL_RUNTIME: RuntimeStatus = {
	imagemagick: {
		available: false,
	},
	registryFileAvailable: false,
}

type TauriDropPayload = {
	paths?: string[]
}

export function useImageWorkspace() {
	const [queue, setQueue] = useState<QueueItem[]>([])
	const [settings, setSettings] = useState<ResizeSettings>(INITIAL_SETTINGS)
	const [runtimeStatus, setRuntimeStatus] = useState<RuntimeStatus>(INITIAL_RUNTIME)
	const [updateStatus, setUpdateStatus] = useState<UpdateStatus | null>(null)
	const [busyTask, setBusyTask] = useState<string | null>(null)
	const [notice, setNotice] = useState('Готово к пакетной обработке изображений.')
	const [rejectedCount, setRejectedCount] = useState(0)

	const queueSizeLabel = useMemo(
		() => formatBytes(queue.reduce((sum, item) => sum + item.size, 0)),
		[queue],
	)

	const refreshRuntime = useCallback(async () => {
		try {
			const status = await getRuntimeStatus()
			setRuntimeStatus(status)
			return status
		} catch (error) {
			setNotice(readError(error))
			return INITIAL_RUNTIME
		}
	}, [])

	const addNativeFiles = useCallback((files: NativeImageFile[], source: QueueSource) => {
		setQueue((current) => {
			const known = new Set(current.map((item) => item.path ?? item.id))
			const incoming = files
				.filter((file) => !known.has(file.path))
				.map<QueueItem>((file) => ({
					id: file.id,
					path: file.path,
					name: file.name,
					extension: file.extension,
					size: file.size,
					sizeLabel: formatBytes(file.size),
					source,
					status: 'queued',
				}))

			return [...incoming, ...current]
		})
	}, [])

	const addPaths = useCallback(
		async (paths: string[], source: QueueSource) => {
			if (paths.length === 0) return

			setBusyTask('scan')
			try {
				const result = await scanInputPaths(paths)
				addNativeFiles(result.accepted, source)
				setRejectedCount(result.rejected.length)
				setNotice(
					result.accepted.length > 0
						? `Добавлено: ${result.accepted.length}. Пропущено: ${result.rejected.length}.`
						: 'Подходящие изображения не найдены.',
				)
			} catch (error) {
				setNotice(readError(error))
			} finally {
				setBusyTask(null)
			}
		},
		[addNativeFiles],
	)

	useEffect(() => {
		void refreshRuntime()
	}, [refreshRuntime])

	useEffect(() => {
		if (!canUseNativeRuntime()) return

		let unlisten: (() => void) | undefined

		void import('@tauri-apps/api/event')
			.then(({ listen }) =>
				listen<TauriDropPayload>('tauri://drag-drop', (event) => {
					const paths = event.payload.paths ?? []
					void addPaths(paths, 'drop')
				}),
			)
			.then((handler) => {
				unlisten = handler
			})
			.catch((error) => {
				console.error('Failed to attach native drop listener:', error)
			})

		return () => {
			unlisten?.()
		}
	}, [addPaths])

	const addFiles = useCallback(
		async (files: FileList | File[], source: QueueSource) => {
			const fileArray = Array.from(files)
			const nativePaths = fileArray
				.map((file) => (file as File & { path?: string }).path)
				.filter((path): path is string => Boolean(path))

			if (nativePaths.length > 0) {
				await addPaths(nativePaths, source)
				return
			}

			const accepted: QueueItem[] = []
			const rejected: string[] = []

			for (const file of fileArray) {
				const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
				if (!ACCEPTED_EXTENSIONS.has(extension)) {
					rejected.push(file.name)
					continue
				}

				accepted.push({
					id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
					name: file.name,
					extension: extension.toUpperCase(),
					size: file.size,
					sizeLabel: formatBytes(file.size),
					source,
					status: 'queued',
				})
			}

			setQueue((current) => [...accepted, ...current])
			setRejectedCount(rejected.length)
			setNotice(
				accepted.length > 0
					? `Добавлено в предпросмотр: ${accepted.length}. Для обработки нужны системные пути Tauri.`
					: 'Подходящие изображения не найдены.',
			)
		},
		[addPaths],
	)

	const runBatch = useCallback(async () => {
		const items = queue.filter((item) => item.path).map((item) => item.path as string)
		if (queue.length === 0) {
			setNotice('Очередь пуста.')
			return
		}

		if (items.length !== queue.length) {
			setNotice('Часть файлов добавлена без системного пути. Запустите приложение как Tauri desktop.')
			return
		}

		setBusyTask('process')
		setQueue((current) =>
			current.map((item) => ({ ...item, status: 'queued', output: undefined, error: undefined })),
		)

		try {
			const result = await resizeBatch(items, settings)
			const processed = new Map(result.processed.map((item) => [item.input, item.output]))
			const failed = new Map(result.failed.map((item) => [item.input, item.error]))

			setQueue((current) =>
				current.map((item) => {
					if (!item.path) return item
					const output = processed.get(item.path)
					const error = failed.get(item.path)

					if (output) return { ...item, status: 'done', output }
					if (error) return { ...item, status: 'failed', error }
					return item
				}),
			)
			setNotice(`Готово: ${result.processed.length}. Ошибок: ${result.failed.length}.`)
			void refreshRuntime()
		} catch (error) {
			setNotice(readError(error))
		} finally {
			setBusyTask(null)
		}
	}, [queue, refreshRuntime, settings])

	const clearQueue = useCallback(() => {
		setQueue([])
		setRejectedCount(0)
		setNotice('Очередь очищена.')
	}, [])

	const removeItem = useCallback((id: string) => {
		setQueue((current) => current.filter((item) => item.id !== id))
	}, [])

	const handleInstallImagemagick = useCallback(async () => {
		setBusyTask('install-imagemagick')
		try {
			const result = await installImagemagick()
			setNotice(result.message)
			await refreshRuntime()
		} catch (error) {
			setNotice(readError(error))
		} finally {
			setBusyTask(null)
		}
	}, [refreshRuntime])

	const handleExplorerIntegration = useCallback(async () => {
		setBusyTask('explorer')
		try {
			const result = await installExplorerIntegration()
			setNotice(result.message)
			await refreshRuntime()
		} catch (error) {
			setNotice(readError(error))
		} finally {
			setBusyTask(null)
		}
	}, [refreshRuntime])

	const handleCheckUpdate = useCallback(async () => {
		setBusyTask('update')
		try {
			const result = await checkUpdate('0.1.0')
			setUpdateStatus(result)
			setNotice(
				result.updateAvailable
					? `Доступна версия ${result.latestVersion}.`
					: 'Установлена актуальная версия.',
			)
		} catch (error) {
			setNotice(readError(error))
		} finally {
			setBusyTask(null)
		}
	}, [])

	return {
		queue,
		settings,
		runtimeStatus,
		updateStatus,
		busyTask,
		notice,
		rejectedCount,
		queueSizeLabel,
		addFiles,
		addPaths,
		runBatch,
		clearQueue,
		removeItem,
		setSettings,
		refreshRuntime,
		handleInstallImagemagick,
		handleExplorerIntegration,
		handleCheckUpdate,
	}
}

function readError(error: unknown) {
	if (error instanceof Error) return error.message
	if (typeof error === 'string') return error
	return 'Неизвестная ошибка.'
}

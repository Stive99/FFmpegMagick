import { OUTPUT_FORMATS, SUPPORTED_FORMATS } from '@/constants/workspace'
import { useImageWorkspace } from '@/features/workspace/useImageWorkspace'
import { useTauriRuntime } from '@/hooks/useTauriRuntime'
import { useWindowChrome } from '@/hooks/useWindowChrome'
import { cx } from '@/lib/classNames'
import type { FitMode, OutputFormat, ProcessingMode, ResizeSettings } from '@/types/workspace'
import type { ChangeEvent, DragEvent } from 'react'
import { useRef, useState } from 'react'

const FIT_OPTIONS = [
	['width', 'По ширине'],
	['contain', 'Вписать'],
	['cover', 'Кадр'],
	['stretch', 'Растянуть'],
] satisfies Array<[FitMode, string]>

const MODE_OPTIONS = [
	['resize', 'Размер'],
	['convert', 'Формат'],
	['resizeConvert', 'Размер + формат'],
] satisfies Array<[ProcessingMode, string]>

function App() {
	const fileInputRef = useRef<HTMLInputElement>(null)
	const [dropActive, setDropActive] = useState(false)
	const { tauriAvailable } = useTauriRuntime()
	const { handleWindowAction, handleChromePointerDown, handleChromeDoubleClick } =
		useWindowChrome(tauriAvailable)
	const workspace = useImageWorkspace()
	const resizingEnabled = workspace.settings.processingMode !== 'convert'
	const formatEnabled = workspace.settings.processingMode !== 'resize'
	const readyToRun =
		workspace.queue.length > 0 &&
		workspace.runtimeStatus.imagemagick.available &&
		workspace.busyTask !== 'process'

	const openFilePicker = () => fileInputRef.current?.click()

	const handlePickerChange = (event: ChangeEvent<HTMLInputElement>) => {
		if (event.target.files) {
			void workspace.addFiles(event.target.files, 'picker')
		}
		event.target.value = ''
	}

	const handleDrop = (event: DragEvent<HTMLDivElement>) => {
		event.preventDefault()
		setDropActive(false)
		void workspace.addFiles(event.dataTransfer.files, 'drop')
	}

	const updateSettings = (patch: Partial<ResizeSettings>) => {
		workspace.setSettings((current) => ({ ...current, ...patch }))
	}

	return (
		<div className="app-shell">
			<input
				ref={fileInputRef}
				type="file"
				accept=".png,.jpg,.jpeg,.gif,.webp,.bmp,.tiff"
				multiple
				hidden
				onChange={handlePickerChange}
			/>

			<header
				className="window-chrome"
				onPointerDown={handleChromePointerDown}
				onDoubleClick={handleChromeDoubleClick}
			>
				<div className="brand-lockup" data-tauri-drag-region>
					<span className="brand-mark">FM</span>
					<div>
						<strong>FFmpegMagick</strong>
						<span>Пакетная обработка через ImageMagick</span>
					</div>
				</div>

				<div className="window-chrome__actions">
					<span className={cx('runtime-pill', tauriAvailable && 'runtime-pill--ready')}>
						{tauriAvailable ? 'Desktop' : 'Preview'}
					</span>
					<div className="window-actions">
						<button
							className="window-action"
							onClick={() => void handleWindowAction('minimize')}
							aria-label="Свернуть"
						>
							-
						</button>
						<button
							className="window-action"
							onClick={() => void handleWindowAction('toggle-maximize')}
							aria-label="Развернуть"
						>
							□
						</button>
						<button
							className="window-action window-action--close"
							onClick={() => void handleWindowAction('close')}
							aria-label="Закрыть"
						>
							×
						</button>
					</div>
				</div>
			</header>

			<main className="workspace workspace--operator">
				<section className="summary-strip summary-strip--operator">
					<SummaryMetric label="Очередь" value={workspace.queue.length.toString()} />
					<SummaryMetric label="Размер" value={workspace.queueSizeLabel} />
					<SummaryMetric
						label="ImageMagick"
						value={workspace.runtimeStatus.imagemagick.available ? 'готов' : 'не найден'}
						tone={workspace.runtimeStatus.imagemagick.available ? 'good' : 'warn'}
					/>
					<SummaryMetric
						label="Проводник"
						value={workspace.runtimeStatus.registryFileAvailable ? 'reg найден' : 'нет reg'}
					/>
				</section>

				<section className="operator-grid">
					<div className="work-panel work-panel--queue">
						<div className="panel-heading">
							<div>
								<span className="eyebrow">Queue</span>
								<h1>Очередь изображений</h1>
							</div>
							<div className="chip-row">
								{SUPPORTED_FORMATS.map((format) => (
									<span className="chip" key={format}>
										{format}
									</span>
								))}
							</div>
						</div>

						<div
							className={cx('drop-zone', dropActive && 'drop-zone--active')}
							onClick={openFilePicker}
							onDragEnter={(event) => {
								event.preventDefault()
								setDropActive(true)
							}}
							onDragOver={(event) => {
								event.preventDefault()
								setDropActive(true)
							}}
							onDragLeave={(event) => {
								event.preventDefault()
								setDropActive(false)
							}}
							onDrop={handleDrop}
							role="button"
							tabIndex={0}
						>
							<strong>{dropActive ? 'Отпустите файлы' : 'Перетащите изображения или папки'}</strong>
							<span>или выберите файлы через проводник</span>
						</div>

						<div className="toolbar">
							<button className="action-button action-button--primary" onClick={openFilePicker}>
								Выбрать файлы
							</button>
							<button className="action-button" onClick={workspace.clearQueue}>
								Очистить
							</button>
							<button
								className="action-button"
								onClick={() => void workspace.refreshRuntime()}
								disabled={workspace.busyTask !== null}
							>
								Обновить статус
							</button>
						</div>

						<div className="queue-table" aria-live="polite">
							{workspace.queue.length > 0 ? (
								workspace.queue.map((item) => (
									<div className="queue-row" key={item.id}>
										<span className={cx('file-state', `file-state--${item.status}`)} />
										<div className="queue-row__main">
											<strong>{item.name}</strong>
											<span>{item.error ?? item.output ?? item.path ?? `${item.extension} · ${item.sizeLabel}`}</span>
										</div>
										<span className={cx('mini-badge', item.status === 'failed' && 'mini-badge--danger')}>
											{item.status === 'done' ? 'готово' : item.status === 'failed' ? 'ошибка' : item.sizeLabel}
										</span>
										<button
											className="remove-button"
											onClick={() => workspace.removeItem(item.id)}
											aria-label={`Удалить ${item.name}`}
										>
											×
										</button>
									</div>
								))
							) : (
								<div className="empty-state">Список пуст</div>
							)}
						</div>
					</div>

					<aside className="side-stack">
						<div className="work-panel">
							<div className="panel-heading panel-heading--compact">
								<div>
									<span className="eyebrow">Process</span>
									<h2>Обработка</h2>
								</div>
								<span className="mini-badge mini-badge--accent">
									{workspace.settings.suffix || '_512x'}
								</span>
							</div>

							<div className="segmented-control segmented-control--three">
								{MODE_OPTIONS.map(([id, label]) => (
									<button
										key={id}
										className={cx(
											'segmented-control__option',
											workspace.settings.processingMode === id && 'segmented-control__option--active',
										)}
										onClick={() => updateSettings({ processingMode: id })}
									>
										{label}
									</button>
								))}
							</div>

							{resizingEnabled && (
								<div className="field-grid">
									<label className="field-group">
										<span>Ширина</span>
										<input
											type="number"
											min={1}
											value={workspace.settings.width}
											onChange={(event) => updateSettings({ width: Number(event.target.value) || 512 })}
										/>
									</label>

									<label className="field-group">
										<span>Высота</span>
										<input
											type="number"
											min={1}
											value={workspace.settings.height ?? workspace.settings.width}
											onChange={(event) => updateSettings({ height: Number(event.target.value) || 512 })}
										/>
									</label>
								</div>
							)}

							<label className="field-group">
								<span>Суффикс копии</span>
								<input
									value={workspace.settings.suffix}
									onChange={(event) => updateSettings({ suffix: event.target.value })}
								/>
							</label>

							{formatEnabled && (
								<label className="field-group">
									<span>Выходной формат</span>
									<select
										value={workspace.settings.outputFormat}
										onChange={(event) =>
											updateSettings({ outputFormat: event.target.value as OutputFormat })
										}
									>
										{OUTPUT_FORMATS.map((format) => (
											<option key={format.id} value={format.id}>
												{format.label}
											</option>
										))}
									</select>
								</label>
							)}

							<div className="segmented-control">
								<button
									className={cx(
										'segmented-control__option',
										workspace.settings.outputMode === 'copy' && 'segmented-control__option--active',
									)}
									onClick={() => updateSettings({ outputMode: 'copy' })}
								>
									Копия
								</button>
								<button
									className={cx(
										'segmented-control__option',
										workspace.settings.outputMode === 'replace' && 'segmented-control__option--active',
									)}
									onClick={() => updateSettings({ outputMode: 'replace' })}
								>
									Замена
								</button>
							</div>

							{resizingEnabled && (
								<div className="segmented-control segmented-control--wrap">
									{FIT_OPTIONS.map(([id, label]) => (
										<button
											key={id}
											className={cx(
												'segmented-control__option',
												workspace.settings.fitMode === id && 'segmented-control__option--active',
											)}
											onClick={() => updateSettings({ fitMode: id })}
										>
											{label}
										</button>
									))}
								</div>
							)}

							<button className="run-button" disabled={!readyToRun} onClick={() => void workspace.runBatch()}>
								{workspace.busyTask === 'process' ? 'Обработка...' : getRunLabel(workspace.settings.processingMode)}
							</button>
						</div>

						<div className="work-panel">
							<div className="panel-heading panel-heading--compact">
								<div>
									<span className="eyebrow">Setup</span>
									<h2>Окружение</h2>
								</div>
								<span
									className={cx(
										'status-pill',
										workspace.runtimeStatus.imagemagick.available ? 'status-pill--good' : 'status-pill--warn',
									)}
								>
									{workspace.runtimeStatus.imagemagick.available ? 'Ready' : 'Missing'}
								</span>
							</div>

							<div className="detail-list">
								<DetailRow
									label="ImageMagick"
									value={workspace.runtimeStatus.imagemagick.version ?? 'не найден'}
								/>
								<DetailRow label="CLI" value={workspace.runtimeStatus.imagemagick.path ?? 'magick.exe'} />
								<DetailRow label="Пропущено" value={workspace.rejectedCount.toString()} />
							</div>

							<div className="toolbar toolbar--stack">
								<button
									className="action-button"
									onClick={() => void workspace.handleInstallImagemagick()}
									disabled={workspace.busyTask !== null}
								>
									{workspace.busyTask === 'install-imagemagick'
										? 'Установка...'
										: 'Установить ImageMagick'}
								</button>
								<button
									className="action-button"
									onClick={() => void workspace.handleExplorerIntegration()}
									disabled={workspace.busyTask !== null}
								>
									Интеграция проводника
								</button>
								<button
									className="action-button"
									onClick={() => void workspace.handleCheckUpdate()}
									disabled={workspace.busyTask !== null}
								>
									Проверить обновление
								</button>
							</div>
						</div>
					</aside>
				</section>

				<footer className="status-bar">
					<span>{workspace.notice}</span>
					<span>
						{workspace.updateStatus?.latestVersion
							? `Latest: ${workspace.updateStatus.latestVersion}`
							: 'Resize · Convert · Batch'}
					</span>
				</footer>
			</main>
		</div>
	)
}

function getRunLabel(mode: ProcessingMode) {
	if (mode === 'convert') return 'Конвертировать'
	if (mode === 'resizeConvert') return 'Изменить и конвертировать'
	return 'Запустить пакет'
}

function SummaryMetric({
	label,
	value,
	tone,
}: {
	label: string
	value: string
	tone?: 'good' | 'warn'
}) {
	return (
		<div className={cx('summary-chip', tone === 'good' && 'summary-chip--good', tone === 'warn' && 'summary-chip--warn')}>
			<span className="summary-chip__label">{label}</span>
			<strong className="summary-chip__value">{value}</strong>
		</div>
	)
}

function DetailRow({ label, value }: { label: string; value: string }) {
	return (
		<div className="detail-row">
			<span>{label}</span>
			<strong>{value}</strong>
		</div>
	)
}

export default App

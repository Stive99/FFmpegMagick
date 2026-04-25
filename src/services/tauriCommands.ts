import { isTauri } from '@tauri-apps/api/core'
import type {
	BatchResult,
	RuntimeStatus,
	ResizeSettings,
	UpdateStatus,
} from '@/types/workspace'

export type NativeImageFile = {
	id: string
	path: string
	name: string
	extension: string
	size: number
}

export type ScanResult = {
	accepted: NativeImageFile[]
	rejected: string[]
}

const DEFAULT_RUNTIME_STATUS: RuntimeStatus = {
	imagemagick: {
		available: false,
	},
	registryFileAvailable: false,
}

export function canUseNativeRuntime() {
	return typeof window !== 'undefined' && isTauri()
}

export async function scanInputPaths(paths: string[]) {
	if (!canUseNativeRuntime() || paths.length === 0) {
		return { accepted: [], rejected: paths } satisfies ScanResult
	}

	const { invoke } = await import('@tauri-apps/api/core')
	return invoke<ScanResult>('scan_input_paths', { paths })
}

export async function getRuntimeStatus() {
	if (!canUseNativeRuntime()) return DEFAULT_RUNTIME_STATUS

	const { invoke } = await import('@tauri-apps/api/core')
	return invoke<RuntimeStatus>('runtime_status')
}

export async function resizeBatch(items: string[], settings: ResizeSettings) {
	if (!canUseNativeRuntime()) {
		throw new Error('Desktop runtime is required for batch processing.')
	}

	const { invoke } = await import('@tauri-apps/api/core')
	return invoke<BatchResult>('resize_batch', {
		request: {
			items,
			settings: {
				...settings,
				fitMode: settings.fitMode === 'crop' ? 'cover' : settings.fitMode,
			},
		},
	})
}

export async function installImagemagick() {
	if (!canUseNativeRuntime()) {
		throw new Error('Desktop runtime is required for dependency installation.')
	}

	const { invoke } = await import('@tauri-apps/api/core')
	return invoke<{ message: string; path?: string }>('install_imagemagick')
}

export async function installExplorerIntegration() {
	if (!canUseNativeRuntime()) {
		throw new Error('Desktop runtime is required for registry integration.')
	}

	const { invoke } = await import('@tauri-apps/api/core')
	return invoke<{ message: string }>('install_explorer_integration')
}

export async function checkUpdate(currentVersion: string) {
	if (!canUseNativeRuntime()) {
		throw new Error('Desktop runtime is required for update checks.')
	}

	const { invoke } = await import('@tauri-apps/api/core')
	return invoke<UpdateStatus>('check_update', { currentVersion })
}

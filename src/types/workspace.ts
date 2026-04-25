import type { ReactNode } from 'react'

export type WorkspaceMode = 'queue' | 'process' | 'setup' | 'advanced'
export type OutputMode = 'copy' | 'replace'
export type FitMode = 'width' | 'contain' | 'cover' | 'stretch' | 'crop'
export type ProcessingMode = 'resize' | 'convert' | 'resizeConvert'
export type OutputFormat = 'original' | 'png' | 'jpg' | 'webp' | 'gif' | 'bmp'
export type QueueSource = 'drop' | 'picker' | 'folder'
export type QueueStatus = 'queued' | 'done' | 'failed'

export type QueueItem = {
	id: string
	path?: string
	name: string
	extension: string
	size: number
	sizeLabel: string
	source: QueueSource
	status: QueueStatus
	output?: string
	error?: string
}

export type ResizeSettings = {
	width: number
	height?: number
	suffix: string
	outputMode: OutputMode
	fitMode: FitMode
	processingMode: ProcessingMode
	outputFormat: OutputFormat
}

export type MagickStatus = {
	available: boolean
	path?: string
	version?: string
}

export type RuntimeStatus = {
	imagemagick: MagickStatus
	registryFileAvailable: boolean
}

export type BatchResult = {
	processed: Array<{ input: string; output: string }>
	failed: Array<{ input: string; error: string }>
}

export type UpdateStatus = {
	currentVersion: string
	latestVersion?: string
	updateAvailable: boolean
	downloadUrl?: string
}

export type WindowAction = 'minimize' | 'toggle-maximize' | 'close'

export type ShellCardProps = {
	title: string
	eyebrow: string
	meta?: ReactNode
	children: ReactNode
	className?: string
	delay?: string
}

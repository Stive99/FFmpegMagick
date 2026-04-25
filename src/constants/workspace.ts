import type { WorkspaceMode } from '@/types/workspace'

export const ACCEPTED_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'tiff'])

export const SUPPORTED_FORMATS = ['PNG', 'JPG', 'GIF', 'WEBP', 'BMP', 'TIFF']

export const OUTPUT_FORMATS = [
	{ id: 'original', label: 'Как исходник' },
	{ id: 'png', label: 'PNG' },
	{ id: 'jpg', label: 'JPG' },
	{ id: 'webp', label: 'WEBP' },
	{ id: 'gif', label: 'GIF' },
	{ id: 'bmp', label: 'BMP' },
] as const

export const WORKSPACE_TABS: Array<{ id: WorkspaceMode; label: string }> = [
	{ id: 'queue', label: 'Очередь' },
	{ id: 'process', label: 'Обработка' },
	{ id: 'setup', label: 'Настройка' },
]

export const EMPTY_QUEUE_HINTS = [
	'Перетащите файлы или папки прямо в рабочую область.',
	'Поддерживаются PNG, JPG, GIF, WEBP, BMP и TIFF.',
	'Старый сценарий FFmpegMagick сохранен: копия с суффиксом _512x через ImageMagick.',
]

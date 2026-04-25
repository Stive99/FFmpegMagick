import { ACCEPTED_EXTENSIONS } from '@/constants/workspace'
import { formatBytes } from '@/lib/formatBytes'
import type { QueueItem, QueueSource } from '@/types/workspace'

export function buildQueueItems(
	files: FileList | File[],
	source: QueueSource,
): { accepted: QueueItem[]; rejected: string[] } {
	const accepted: QueueItem[] = []
	const rejected: string[] = []

	for (const file of Array.from(files)) {
		const extension = file.name.split('.').pop()?.toLowerCase() ?? ''

		if (!ACCEPTED_EXTENSIONS.has(extension)) {
			rejected.push(file.name)
			continue
		}

		accepted.push({
			id: `${file.name}-${file.size}-${source}-${crypto.randomUUID()}`,
			name: file.name,
			extension: extension.toUpperCase(),
			size: file.size,
			sizeLabel: formatBytes(file.size),
			source,
			status: 'queued',
		})
	}

	return { accepted, rejected }
}

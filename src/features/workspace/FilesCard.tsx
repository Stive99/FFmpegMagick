import { EMPTY_QUEUE_HINTS } from '@/constants/workspace'
import { ShellCard } from '@/components/layout/ShellCard'
import type { QueueItem } from '@/types/workspace'

type FilesCardProps = {
	queue: QueueItem[]
	queueSizeLabel: string
	onRemoveQueueItem: (id: string) => void
}

export function FilesCard({ queue, queueSizeLabel, onRemoveQueueItem }: FilesCardProps) {
	return (
		<ShellCard
			title="Recent Files"
			eyebrow="Queue View"
			meta={
				<>
					<span className="mini-badge">{queue.length.toString().padStart(2, '0')}</span>
					<span className="mini-badge">{queueSizeLabel}</span>
				</>
			}
			className="shell-card--files"
			delay="280ms"
		>
			<div className="queue-list">
				{queue.length > 0 ? (
					queue.map((item) => (
						<div key={item.id} className="queue-item">
							<div className="queue-item__copy">
								<strong>{item.name}</strong>
								<span>
									{item.extension} . {item.sizeLabel} . added via {item.source}
								</span>
							</div>
							<button
								className="remove-button"
								onClick={() => onRemoveQueueItem(item.id)}
								aria-label={`Remove ${item.name} from queue`}
							>
								x
							</button>
						</div>
					))
				) : (
					<div className="empty-stack">
						{EMPTY_QUEUE_HINTS.map((hint) => (
							<div key={hint} className="empty-item">
								{hint}
							</div>
						))}
					</div>
				)}
			</div>
		</ShellCard>
	)
}

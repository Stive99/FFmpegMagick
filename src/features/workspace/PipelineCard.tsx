import { ShellCard } from '@/components/layout/ShellCard'
import { cx } from '@/lib/classNames'
import type { FitMode, OutputMode } from '@/types/workspace'

type PipelineCardProps = {
	queueCount: number
	queueSizeLabel: string
	rejectedCount: number
	outputMode: OutputMode
	fitMode: FitMode
	contextMenuReady: boolean
	onRunResize: () => void
	onContextMenuToggle: () => void
}

export function PipelineCard({
	queueCount,
	queueSizeLabel,
	rejectedCount,
	outputMode,
	fitMode,
	contextMenuReady,
	onRunResize,
	onContextMenuToggle,
}: PipelineCardProps) {
	return (
		<ShellCard
			title="Pipeline"
			eyebrow="Batch Flow"
			meta={
				<>
					<span className="mini-badge">{queueSizeLabel}</span>
					<span className={cx('mini-badge', rejectedCount > 0 && 'mini-badge--warn')}>
						{rejectedCount} rejected
					</span>
				</>
			}
			delay="160ms"
		>
			<div className="action-stack">
				<button className="action-button action-button--primary" onClick={onRunResize}>
					Run 512x Batch
				</button>
				<button className="action-button" onClick={onContextMenuToggle}>
					{contextMenuReady ? 'Disable Explorer Hook' : 'Enable Explorer Hook'}
				</button>
			</div>

			<div className="detail-list">
				<div className="detail-row">
					<span>Queued Files</span>
					<strong>{queueCount}</strong>
				</div>
				<div className="detail-row">
					<span>Output Mode</span>
					<strong>{outputMode === 'copy' ? 'Copy' : 'Replace'}</strong>
				</div>
				<div className="detail-row">
					<span>Resize Strategy</span>
					<strong>{fitMode}</strong>
				</div>
			</div>

			<p className="panel-note">
				Queue management is live already. The actual resize command should be the next
				Tauri backend step after the UI.
			</p>
		</ShellCard>
	)
}

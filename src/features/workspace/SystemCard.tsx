import { ShellCard } from '@/components/layout/ShellCard'
import { cx } from '@/lib/classNames'
import type { WorkspaceMode } from '@/types/workspace'

type SystemCardProps = {
	mode: WorkspaceMode
	tauriAvailable: boolean
	runtimeLabel: string
	monitorInfo: string
	queueSizeLabel: string
	lastNotice: string
}

export function SystemCard({
	mode,
	tauriAvailable,
	runtimeLabel,
	monitorInfo,
	queueSizeLabel,
	lastNotice,
}: SystemCardProps) {
	return (
		<ShellCard
			title="System State"
			eyebrow="Diagnostics"
			meta={
				<>
					<span className={cx('mini-badge', tauriAvailable && 'mini-badge--good')}>
						{tauriAvailable ? 'Desktop' : 'Preview'}
					</span>
					<span className="mini-badge">{mode}</span>
				</>
			}
			delay="340ms"
		>
			<div className="detail-list">
				<div className="detail-row">
					<span>Runtime</span>
					<strong>{runtimeLabel}</strong>
				</div>
				<div className="detail-row">
					<span>Display</span>
					<strong>{monitorInfo}</strong>
				</div>
				<div className="detail-row">
					<span>Queue Size</span>
					<strong>{queueSizeLabel}</strong>
				</div>
			</div>

			<div className="notice-box">
				<span className="notice-box__label">Last Notice</span>
				<p>{lastNotice}</p>
			</div>
		</ShellCard>
	)
}

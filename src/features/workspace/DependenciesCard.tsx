import { ShellCard } from '@/components/layout/ShellCard'
import { cx } from '@/lib/classNames'

type DependenciesCardProps = {
	imageMagickReady: boolean
	contextMenuReady: boolean
	onImageMagickToggle: () => void
	onContextMenuToggle: () => void
}

export function DependenciesCard({
	imageMagickReady,
	contextMenuReady,
	onImageMagickToggle,
	onContextMenuToggle,
}: DependenciesCardProps) {
	return (
		<ShellCard
			title="Dependencies"
			eyebrow="Setup"
			meta={
				<>
					<span className={cx('mini-badge', imageMagickReady && 'mini-badge--good')}>
						{imageMagickReady ? 'Ready' : 'Missing'}
					</span>
					<span className="mini-badge">CLI</span>
				</>
			}
			delay="220ms"
		>
			<div className="dependency-list">
				<div className="dependency-item">
					<div className="dependency-item__copy">
						<strong>ImageMagick</strong>
						<span>Required for the 512x resize pass from the original app.</span>
					</div>
					<span
						className={cx(
							'status-pill',
							imageMagickReady ? 'status-pill--good' : 'status-pill--warn',
						)}
					>
						{imageMagickReady ? 'Installed' : 'Missing'}
					</span>
				</div>

				<div className="dependency-item">
					<div className="dependency-item__copy">
						<strong>Explorer Context Menu</strong>
						<span>Mirrors the old .reg integration entry point.</span>
					</div>
					<span
						className={cx(
							'status-pill',
							contextMenuReady ? 'status-pill--good' : 'status-pill--muted',
						)}
					>
						{contextMenuReady ? 'Connected' : 'Disabled'}
					</span>
				</div>

				<div className="dependency-item">
					<div className="dependency-item__copy">
						<strong>FFmpeg Bridge</strong>
						<span>Optional now, but the shell is ready for future media tools.</span>
					</div>
					<span className="status-pill status-pill--muted">Optional</span>
				</div>
			</div>

			<div className="action-row">
				<button className="action-button" onClick={onImageMagickToggle}>
					{imageMagickReady ? 'Mark Missing' : 'Mark Installed'}
				</button>
				<button className="action-button" onClick={onContextMenuToggle}>
					{contextMenuReady ? 'Disable Hook' : 'Enable Hook'}
				</button>
			</div>
		</ShellCard>
	)
}

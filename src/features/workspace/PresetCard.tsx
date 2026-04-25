import { ShellCard } from '@/components/layout/ShellCard'
import { cx } from '@/lib/classNames'
import type { FitMode, OutputMode } from '@/types/workspace'

type PresetCardProps = {
	suffix: string
	outputMode: OutputMode
	fitMode: FitMode
	onSuffixChange: (suffix: string) => void
	onOutputModeChange: (mode: OutputMode) => void
	onFitModeChange: (mode: FitMode) => void
}

export function PresetCard({
	suffix,
	outputMode,
	fitMode,
	onSuffixChange,
	onOutputModeChange,
	onFitModeChange,
}: PresetCardProps) {
	return (
		<ShellCard
			title="Resize Preset"
			eyebrow="Images"
			meta={
				<>
					<span className="mini-badge mini-badge--accent">512x</span>
					<span className="mini-badge">ImageMagick</span>
				</>
			}
			delay="100ms"
		>
			<div className="metric-grid">
				<div className="metric-tile">
					<span className="metric-tile__label">Target Size</span>
					<strong className="metric-tile__value">512x</strong>
				</div>
				<label className="field-group">
					<span className="field-group__label">Output Suffix</span>
					<input
						className="field-group__input"
						value={suffix}
						onChange={(event) => onSuffixChange(event.target.value)}
					/>
				</label>
			</div>

			<div className="stack-group">
				<div className="segmented-control">
					<button
						className={cx(
							'segmented-control__option',
							outputMode === 'copy' && 'segmented-control__option--active',
						)}
						onClick={() => onOutputModeChange('copy')}
					>
						Copy Output
					</button>
					<button
						className={cx(
							'segmented-control__option',
							outputMode === 'replace' && 'segmented-control__option--active',
						)}
						onClick={() => onOutputModeChange('replace')}
					>
						Replace Files
					</button>
				</div>

				<div className="segmented-control">
					<button
						className={cx(
							'segmented-control__option',
							fitMode === 'contain' && 'segmented-control__option--active',
						)}
						onClick={() => onFitModeChange('contain')}
					>
						Contain
					</button>
					<button
						className={cx(
							'segmented-control__option',
							fitMode === 'crop' && 'segmented-control__option--active',
						)}
						onClick={() => onFitModeChange('crop')}
					>
						Crop
					</button>
					<button
						className={cx(
							'segmented-control__option',
							fitMode === 'stretch' && 'segmented-control__option--active',
						)}
						onClick={() => onFitModeChange('stretch')}
					>
						Stretch
					</button>
				</div>
			</div>

			<p className="panel-note">
				The old flow appended <code>{suffix || '_512x'}</code> to processed files and
				relied on ImageMagick for the resize pass. This card keeps that story but in
				a denser desktop layout.
			</p>
		</ShellCard>
	)
}

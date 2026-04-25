type SummaryStripProps = {
	queueCount: number
	suffix: string
	runtimeLabel: string
	monitorInfo: string
}

export function SummaryStrip({
	queueCount,
	suffix,
	runtimeLabel,
	monitorInfo,
}: SummaryStripProps) {
	return (
		<section className="summary-strip">
			<div className="summary-chip">
				<span className="summary-chip__label">Queue</span>
				<strong className="summary-chip__value">
					{queueCount.toString().padStart(2, '0')}
				</strong>
			</div>
			<div className="summary-chip">
				<span className="summary-chip__label">Preset</span>
				<strong className="summary-chip__value">512x {suffix || '_512x'}</strong>
			</div>
			<div className="summary-chip">
				<span className="summary-chip__label">Runtime</span>
				<strong className="summary-chip__value">{runtimeLabel}</strong>
			</div>
			<div className="summary-chip">
				<span className="summary-chip__label">Display</span>
				<strong className="summary-chip__value">{monitorInfo}</strong>
			</div>
		</section>
	)
}

import { SUPPORTED_FORMATS } from '@/constants/workspace'
import { ShellCard } from '@/components/layout/ShellCard'
import { cx } from '@/lib/classNames'
import type { DragEvent, KeyboardEvent } from 'react'
import { useState } from 'react'

type QueueCardProps = {
	queueCount: number
	dedupeQueue: boolean
	keepAspect: boolean
	onOpenFilePicker: () => void
	onClearQueue: () => void
	onDedupeToggle: () => void
	onKeepAspectToggle: () => void
	onFilesAdd: (files: FileList, source: 'drop') => void
}

export function QueueCard({
	queueCount,
	dedupeQueue,
	keepAspect,
	onOpenFilePicker,
	onClearQueue,
	onDedupeToggle,
	onKeepAspectToggle,
	onFilesAdd,
}: QueueCardProps) {
	const [dropActive, setDropActive] = useState(false)

	const handleDrop = (event: DragEvent<HTMLDivElement>) => {
		event.preventDefault()
		setDropActive(false)
		onFilesAdd(event.dataTransfer.files, 'drop')
	}

	const handleDropZoneKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault()
			onOpenFilePicker()
		}
	}

	return (
		<ShellCard
			title="Input Queue"
			eyebrow="Capture"
			meta={
				<>
					<span className="mini-badge">{queueCount.toString().padStart(2, '0')} items</span>
					<span className={cx('mini-badge', queueCount > 0 && 'mini-badge--good')}>
						{queueCount > 0 ? 'Ready' : 'Idle'}
					</span>
				</>
			}
			className="shell-card--queue"
			delay="40ms"
		>
			<div
				className={cx('drop-zone', dropActive && 'drop-zone--active')}
				onClick={onOpenFilePicker}
				onDragEnter={(event) => {
					event.preventDefault()
					setDropActive(true)
				}}
				onDragLeave={(event) => {
					event.preventDefault()
					setDropActive(false)
				}}
				onDragOver={(event) => {
					event.preventDefault()
					setDropActive(true)
				}}
				onDrop={handleDrop}
				onKeyDown={handleDropZoneKeyDown}
				role="button"
				tabIndex={0}
			>
				<span className="drop-zone__eyebrow">
					{dropActive ? 'Release to queue files' : 'Drop images or click to browse'}
				</span>
				<h3 className="drop-zone__title">Build a clean batch queue in one move.</h3>
				<p className="drop-zone__copy">
					The original WinForms tool accepted images through drag and drop, kept a
					visible queue, and processed everything as one batch.
				</p>

				<div className="chip-row">
					{SUPPORTED_FORMATS.map((format) => (
						<span key={format} className="chip chip--accent">
							{format}
						</span>
					))}
				</div>
			</div>

			<div className="action-row">
				<button className="action-button action-button--primary" onClick={onOpenFilePicker}>
					Open Files
				</button>
				<button className="action-button" onClick={onClearQueue}>
					Clear List
				</button>
				<button
					className={cx('toggle-pill', dedupeQueue && 'toggle-pill--active')}
					onClick={onDedupeToggle}
				>
					Dedupe {dedupeQueue ? 'ON' : 'OFF'}
				</button>
				<button
					className={cx('toggle-pill', keepAspect && 'toggle-pill--active')}
					onClick={onKeepAspectToggle}
				>
					Keep Ratio {keepAspect ? 'ON' : 'OFF'}
				</button>
			</div>
		</ShellCard>
	)
}

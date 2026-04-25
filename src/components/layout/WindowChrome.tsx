import { WORKSPACE_TABS } from '@/constants/workspace'
import { cx } from '@/lib/classNames'
import type { WorkspaceMode, WindowAction } from '@/types/workspace'
import type { MouseEvent, PointerEvent } from 'react'

type WindowChromeProps = {
	mode: WorkspaceMode
	tauriAvailable: boolean
	onModeChange: (mode: WorkspaceMode) => void
	onWindowAction: (action: WindowAction) => void
	onChromePointerDown: (event: PointerEvent<HTMLElement>) => void
	onChromeDoubleClick: (event: MouseEvent<HTMLElement>) => void
}

export function WindowChrome({
	mode,
	tauriAvailable,
	onModeChange,
	onWindowAction,
	onChromePointerDown,
	onChromeDoubleClick,
}: WindowChromeProps) {
	return (
		<header
			className="window-chrome"
			onPointerDown={onChromePointerDown}
			onDoubleClick={onChromeDoubleClick}
		>
			<div className="window-chrome__nav">
				<button
					className="brand-chip"
					onClick={() => onModeChange('advanced')}
					aria-label="Open advanced workspace"
				>
					FM
				</button>

				<div className="mode-tabs">
					{WORKSPACE_TABS.map((tab) => (
						<button
							key={tab.id}
							className={cx('mode-tab', mode === tab.id && 'mode-tab--active')}
							onClick={() => onModeChange(tab.id)}
						>
							{tab.label}
						</button>
					))}
				</div>
			</div>

			<div className="window-chrome__title" data-tauri-drag-region>
				<span className="window-chrome__mark">beta</span>
				<span>FFmpegMagick</span>
			</div>

			<div className="window-chrome__actions">
				<span className={cx('runtime-pill', tauriAvailable && 'runtime-pill--ready')}>
					{tauriAvailable ? 'Desktop' : 'Preview'}
				</span>

				<div className="window-actions">
					<button
						className="window-action"
						onClick={() => onWindowAction('minimize')}
						aria-label="Minimize window"
					>
						-
					</button>
					<button
						className="window-action"
						onClick={() => onWindowAction('toggle-maximize')}
						aria-label="Toggle maximize"
					>
						o
					</button>
					<button
						className="window-action window-action--close"
						onClick={() => onWindowAction('close')}
						aria-label="Close window"
					>
						x
					</button>
				</div>
			</div>
		</header>
	)
}

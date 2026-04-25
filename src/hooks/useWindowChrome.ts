import type { MouseEvent, PointerEvent } from 'react'
import type { WindowAction } from '@/types/workspace'

const INTERACTIVE_CHROME_SELECTOR =
	'button, input, select, textarea, a, [role="button"], [data-window-control]'

function isInteractiveChromeTarget(target: EventTarget) {
	return target instanceof Element && Boolean(target.closest(INTERACTIVE_CHROME_SELECTOR))
}

export function useWindowChrome(tauriAvailable: boolean) {
	const handleWindowAction = async (action: WindowAction) => {
		if (!tauriAvailable) return

		try {
			const { getCurrentWindow } = await import('@tauri-apps/api/window')
			const currentWindow = getCurrentWindow()

			switch (action) {
				case 'minimize':
					await currentWindow.minimize()
					return
				case 'toggle-maximize':
					await currentWindow.toggleMaximize()
					return
				case 'close':
					await currentWindow.close()
					return
			}
		} catch (error) {
			console.error(`Failed to perform window action: ${action}`, error)
		}
	}

	const handleChromePointerDown = async (event: PointerEvent<HTMLElement>) => {
		if (!tauriAvailable || event.button !== 0 || event.detail > 1) return
		if (isInteractiveChromeTarget(event.target)) return

		try {
			const { getCurrentWindow } = await import('@tauri-apps/api/window')
			await getCurrentWindow().startDragging()
		} catch (error) {
			console.error('Failed to start window dragging:', error)
		}
	}

	const handleChromeDoubleClick = (event: MouseEvent<HTMLElement>) => {
		if (isInteractiveChromeTarget(event.target)) return
		void handleWindowAction('toggle-maximize')
	}

	return {
		handleWindowAction,
		handleChromePointerDown,
		handleChromeDoubleClick,
	}
}

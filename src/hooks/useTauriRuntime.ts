import { isTauri } from '@tauri-apps/api/core'
import { useEffect, useState } from 'react'

function getTauriAvailable() {
	return typeof window !== 'undefined' && isTauri()
}

export function useTauriRuntime() {
	const [tauriAvailable] = useState(getTauriAvailable)
	const [monitorInfo, setMonitorInfo] = useState('Detecting current display...')

	useEffect(() => {
		if (!tauriAvailable) {
			setMonitorInfo('Browser preview mode')
			return
		}

		let cancelled = false

		void import('@tauri-apps/api/window')
			.then(({ currentMonitor }) => currentMonitor())
			.then((monitor) => {
				if (cancelled) return

				if (!monitor) {
					setMonitorInfo('Display not detected')
					return
				}

				setMonitorInfo(`${monitor.size.width}x${monitor.size.height}`)
			})
			.catch((error) => {
				if (cancelled) return
				console.error('Failed to read monitor information:', error)
				setMonitorInfo('Display lookup failed')
			})

		return () => {
			cancelled = true
		}
	}, [tauriAvailable])

	return {
		tauriAvailable,
		monitorInfo,
		runtimeLabel: tauriAvailable ? 'Tauri desktop' : 'Browser preview',
	}
}

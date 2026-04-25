import { SUPPORTED_FORMATS } from '@/constants/workspace'

export function AppFooter() {
	return (
		<footer className="app-footer">
			<span>
				UI queueing is live. Resize, install and registry actions are represented as
				frontend flow until the Tauri backend is wired.
			</span>
			<span>{SUPPORTED_FORMATS.join(' / ')}</span>
		</footer>
	)
}

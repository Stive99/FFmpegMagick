import type { ReactNode } from 'react'
import type { WorkspaceMode } from '@/types/workspace'

type WorkspacePanelsProps = {
	mode: WorkspaceMode
	cards: {
		queue: ReactNode
		preset: ReactNode
		pipeline: ReactNode
		dependencies: ReactNode
		files: ReactNode
		system: ReactNode
	}
}

export function WorkspacePanels({ mode, cards }: WorkspacePanelsProps) {
	if (mode === 'queue') {
		return (
			<div className="panel-grid panel-grid--queue">
				{cards.queue}
				{cards.files}
				{cards.pipeline}
				{cards.system}
			</div>
		)
	}

	if (mode === 'setup') {
		return (
			<div className="panel-grid panel-grid--setup">
				{cards.dependencies}
				{cards.system}
				{cards.preset}
				{cards.queue}
			</div>
		)
	}

	return (
		<div className="panel-grid panel-grid--advanced">
			{cards.queue}
			{cards.preset}
			{cards.pipeline}
			{cards.dependencies}
			{cards.files}
			{cards.system}
		</div>
	)
}

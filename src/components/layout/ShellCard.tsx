import { cx } from '@/lib/classNames'
import type { ShellCardProps } from '@/types/workspace'

export function ShellCard({
	title,
	eyebrow,
	meta,
	children,
	className,
	delay,
}: ShellCardProps) {
	return (
		<section
			className={cx('shell-card', className)}
			style={delay ? { animationDelay: delay } : undefined}
		>
			<div className="shell-card__header">
				<div className="shell-card__heading">
					<span className="shell-card__eyebrow">{eyebrow}</span>
					<h2 className="shell-card__title">{title}</h2>
				</div>
				{meta ? <div className="shell-card__meta">{meta}</div> : null}
			</div>
			<div className="shell-card__body">{children}</div>
		</section>
	)
}

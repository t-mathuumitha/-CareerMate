export type ProgressTone = 'purple' | 'secondary' | 'mint' | 'blue'

interface ProgressBarProps {
  value: number | null
  max?: number
  tone?: ProgressTone
  heightClass?: string
  ariaLabel?: string
}

const FILL_CLASSES: Record<ProgressTone, string> = {
  purple: 'bg-accent',
  secondary: 'bg-accent-light',
  mint: 'bg-[#174B3A] dark:bg-[#83A98C]',
  blue: 'bg-sage-ink dark:bg-sage',
}

export function ProgressBar({
  value,
  max = 100,
  tone = 'purple',
  heightClass = 'h-2',
  ariaLabel = 'Progress',
}: ProgressBarProps) {
  const isUnassessed = value === null || !Number.isFinite(value)
  const safePercent = isUnassessed
    ? 0
    : Math.max(0, Math.min(100, Math.round((value / max) * 100)))

  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={isUnassessed ? undefined : safePercent}
      aria-valuetext={isUnassessed ? 'Not Yet Assessed' : `${safePercent}%`}
      className={`w-full overflow-hidden rounded-full ${
        isUnassessed
          ? 'border border-dashed border-border-strong bg-surface-muted/70'
          : 'bg-sage-wash'
      } ${heightClass}`}
    >
      {!isUnassessed && (
        <div
          className={`h-full rounded-full transition-all duration-300 ${FILL_CLASSES[tone]}`}
          style={{ width: `${safePercent}%` }}
        />
      )}
    </div>
  )
}

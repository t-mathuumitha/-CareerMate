export type ProgressTone = 'purple' | 'secondary' | 'mint' | 'blue'

interface ProgressBarProps {
  value: number | null
  max?: number
  tone?: ProgressTone
  heightClass?: string
  ariaLabel?: string
}

const FILL_CLASSES: Record<ProgressTone, string> = {
  purple: 'bg-[#6542C8] dark:bg-[#8B6CE8]',
  secondary: 'bg-[#9B7AEA] dark:bg-[#B49BFF]',
  mint: 'bg-[#46B985] dark:bg-emerald-400',
  blue: 'bg-[#7F98F5] dark:bg-indigo-400',
}

export function ProgressBar({
  value,
  max = 100,
  tone = 'purple',
  heightClass = 'h-2.5',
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
          ? 'border border-dashed border-border-strong bg-surface-muted/60 dark:border-[#3D3868]'
          : 'bg-[#E9DFFF] dark:bg-[#2F2957]'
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

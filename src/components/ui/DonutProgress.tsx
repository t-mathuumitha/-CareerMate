interface DonutProgressProps {
  value: number | null
  max?: number
  label?: string
  size?: number
  strokeWidth?: number
  tone?: 'burgundy' | 'sage'
}

export function DonutProgress({
  value,
  max = 100,
  label,
  size = 132,
  strokeWidth = 11,
  tone = 'burgundy',
}: DonutProgressProps) {
  const isUnassessed = value === null || !Number.isFinite(value)
  const clamped = isUnassessed ? 0 : Math.max(0, Math.min(max, value))
  const percent = (clamped / max) * 100
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (percent / 100) * circumference
  const displayLabel = label ?? (isUnassessed ? '—' : `${Math.round(percent)}%`)

  const strokeClass =
    tone === 'sage'
      ? 'text-sage-ink dark:text-sage'
      : 'text-accent-text'

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={
        isUnassessed
          ? label
            ? `Not Yet Assessed: ${label}`
            : 'Not Yet Assessed'
          : `Progress ${displayLabel}`
      }
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={isUnassessed ? '5 5' : undefined}
          className={
            isUnassessed
              ? 'text-border-strong'
              : 'text-sage-wash'
          }
        />
        {!isUnassessed && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className={`${strokeClass} transition-all duration-500`}
          />
        )}
      </svg>
      <span
        className={`absolute text-center tabular-nums font-bold ${
          size <= 96 ? 'text-base' : 'text-xl'
        } ${isUnassessed ? 'text-content-muted' : 'text-content-primary'}`}
      >
        {displayLabel}
      </span>
    </div>
  )
}

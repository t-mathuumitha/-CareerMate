interface DonutProgressProps {
  value: number | null
  max?: number
  label?: string
  size?: number
  strokeWidth?: number
}

export function DonutProgress({
  value,
  max = 100,
  label,
  size = 132,
  strokeWidth = 14,
}: DonutProgressProps) {
  const isUnassessed = value === null || !Number.isFinite(value)
  const clamped = isUnassessed ? 0 : Math.max(0, Math.min(max, value))
  const percent = (clamped / max) * 100
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (percent / 100) * circumference
  const displayLabel = label ?? (isUnassessed ? '—' : `${Math.round(percent)}%`)

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={isUnassessed ? (label ? `Not Yet Assessed: ${label}` : 'Not Yet Assessed') : `Progress ${displayLabel}`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={isUnassessed ? '6 6' : undefined}
          className={
            isUnassessed
              ? 'text-border-strong dark:text-[#3D3868]'
              : 'text-[#E9DFFF] dark:text-[#2F2957]'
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
            className="text-[#6542C8] transition-all duration-500 dark:text-[#9B7AEA]"
          />
        )}
      </svg>
      <span
        className={`absolute text-center text-xl font-extrabold ${
          isUnassessed ? 'text-content-muted' : 'text-[#6542C8] dark:text-[#D5C7FF]'
        }`}
      >
        {displayLabel}
      </span>
    </div>
  )
}

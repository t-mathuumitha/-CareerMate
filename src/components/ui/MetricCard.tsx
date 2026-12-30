import React from 'react'

export type MetricAccent = 'lavender' | 'yellow' | 'blue' | 'mint'

interface MetricCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon?: React.ReactNode
  accent?: MetricAccent
  className?: string
  onClick?: () => void
}

const ICON_ACCENTS: Record<MetricAccent, string> = {
  lavender: 'bg-accent-wash text-accent-text',
  yellow: 'bg-[#F7EED7] text-[#6C4E12] dark:bg-[#342C1C] dark:text-[#EBD6A5]',
  blue: 'bg-sage-wash text-sage-ink',
  mint: 'bg-sage-wash text-[#174B3A] dark:bg-[#21372E] dark:text-[#C7DDD0]',
}

export function MetricCard({
  title,
  value,
  subtitle,
  icon,
  accent = 'lavender',
  className = '',
  onClick,
}: MetricCardProps) {
  const Tag = onClick ? 'button' : 'div'

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`flex w-full flex-col justify-between rounded-xl border border-border-subtle bg-surface p-5 text-left shadow-card transition-colors duration-150 ${
        onClick
          ? 'cursor-pointer hover:border-border-strong hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'
          : ''
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-content-secondary">{title}</span>
        {icon && (
          <div
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${ICON_ACCENTS[accent]}`}
          >
            {icon}
          </div>
        )}
      </div>
      <span className="mt-3 tabular-nums text-2xl font-bold tracking-tight text-content-primary sm:text-[28px]">
        {value}
      </span>
      {subtitle && (
        <span className="mt-1.5 text-xs leading-relaxed text-content-muted">
          {subtitle}
        </span>
      )}
    </Tag>
  )
}

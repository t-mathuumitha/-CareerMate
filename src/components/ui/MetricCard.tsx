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
  lavender: 'bg-[#E9DFFF] text-[#6542C8] dark:bg-[#2F2957] dark:text-[#C5B3FF]',
  yellow: 'bg-[#FFF0C2] text-[#7A5900] dark:bg-amber-400/20 dark:text-amber-200',
  blue: 'bg-[#B9C8FF] text-[#242344] dark:bg-indigo-400/25 dark:text-indigo-100',
  mint: 'bg-[#D9F4E8] text-[#175A3E] dark:bg-emerald-500/20 dark:text-emerald-200',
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
      className={`flex w-full flex-col justify-between rounded-[16px] border border-border-subtle bg-surface p-5 text-left shadow-card transition-all ${
        onClick
          ? 'cursor-pointer hover:-translate-y-0.5 hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6542C8]'
          : ''
      } ${className}`}
    >
      {icon && (
        <div
          className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl ${ICON_ACCENTS[accent]}`}
        >
          {icon}
        </div>
      )}
      <span className="text-xs font-medium text-content-muted">{title}</span>
      <span className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#6542C8] dark:text-[#B49BFF] sm:text-3xl">
        {value}
      </span>
      {subtitle && (
        <span className="mt-1.5 text-[11px] leading-relaxed text-content-muted">
          {subtitle}
        </span>
      )}
    </Tag>
  )
}

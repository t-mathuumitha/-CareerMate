interface LogoProps {
  variant?: 'light' | 'dark' | 'hero'
  badge?: string
  showHeart?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function Logo({
  variant = 'light',
  badge,
  size = 'md',
}: LogoProps) {
  const iconBoxClasses =
    variant === 'hero'
      ? 'bg-[#FFFFFF] text-[#174B3A]'
      : variant === 'dark'
        ? 'bg-[#EBD6A5] text-[#20352C]'
        : 'bg-[#174B3A] text-[#FFFFFF] dark:bg-[#1F634C] dark:text-[#FFFFFF]'

  const textClass =
    variant === 'hero' || variant === 'dark'
      ? 'text-[#FFFFFF]'
      : 'text-content-primary'

  const boxSize =
    size === 'lg'
      ? 'h-9 w-9 text-base rounded-lg'
      : size === 'sm'
        ? 'h-7 w-7 text-xs rounded-md'
        : 'h-8 w-8 text-sm rounded-lg'

  const wordmarkSize =
    size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-base' : 'text-lg'

  return (
    <div className="inline-flex flex-col gap-1">
      <div className="inline-flex items-center gap-2.5 whitespace-nowrap">
        <span
          className={`inline-flex shrink-0 items-center justify-center font-editorial font-semibold ${boxSize} ${iconBoxClasses}`}
          aria-hidden="true"
        >
          C
        </span>
        <span className={`font-editorial font-semibold tracking-tight ${wordmarkSize} ${textClass}`}>
          CareerMate
        </span>
      </div>
      {badge && (
        <span className="inline-flex w-fit items-center rounded-md bg-sage-wash px-2 py-0.5 text-[11px] font-medium text-content-secondary">
          {badge}
        </span>
      )}
    </div>
  )
}

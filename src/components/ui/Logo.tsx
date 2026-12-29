interface LogoProps {
  variant?: 'light' | 'dark' | 'hero'
  badge?: string
  showHeart?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function Logo({
  variant = 'light',
  badge,
  showHeart = false,
  size = 'md',
}: LogoProps) {
  const iconBoxClasses =
    variant === 'hero'
      ? 'bg-white text-[#6542C8]'
      : variant === 'dark'
        ? 'bg-white text-[#242344]'
        : 'bg-[#6542C8] text-white'

  const textClass =
    variant === 'hero' || variant === 'dark'
      ? 'text-white'
      : 'text-content-primary'

  const boxSize =
    size === 'lg' ? 'h-10 w-10 text-lg rounded-xl' : size === 'sm' ? 'h-7 w-7 text-xs rounded-lg' : 'h-9 w-9 text-base rounded-xl'

  const wordmarkSize =
    size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-base' : 'text-lg'

  return (
    <div className="inline-flex flex-col gap-1.5">
      <div className="inline-flex items-center gap-2.5">
        <span
          className={`inline-flex items-center justify-center font-extrabold shadow-sm ${boxSize} ${iconBoxClasses}`}
          aria-hidden="true"
        >
          C
        </span>
        <span className={`font-bold tracking-tight ${wordmarkSize} ${textClass}`}>
          CareerMate
        </span>
        {showHeart && (
          <span aria-hidden="true" className="text-base leading-none">
            💜
          </span>
        )}
      </div>
      {badge && (
        <span className="inline-flex w-fit items-center rounded-full bg-[#6542C8] px-2.5 py-0.5 text-[11px] font-semibold text-white">
          {badge}
        </span>
      )}
    </div>
  )
}

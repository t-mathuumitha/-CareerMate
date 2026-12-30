import React from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'lavender' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-[#FFFFFF] hover:bg-accent-hover active:scale-[0.99] shadow-xs disabled:bg-sage-wash disabled:text-content-muted',
  secondary:
    'bg-surface text-content-primary border border-border-strong hover:bg-surface-muted hover:border-[#174B3A]/45 dark:hover:border-[#83A98C]/60 disabled:opacity-50',
  lavender:
    'bg-sage-wash text-content-primary border border-border-subtle hover:bg-[#83A98C]/30 disabled:opacity-60',
  ghost:
    'bg-transparent text-content-secondary hover:bg-surface-muted hover:text-content-primary disabled:opacity-50',
  danger:
    'bg-[#8A2D36] text-[#FFFFFF] hover:bg-[#6E222A] dark:bg-[#9E3C46] dark:text-[#FFFFFF] dark:hover:bg-[#B24954] disabled:opacity-50',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 text-xs rounded-lg',
  md: 'min-h-[42px] px-4.5 py-2 text-sm rounded-lg',
  lg: 'min-h-[46px] px-6 py-2.5 text-sm rounded-lg',
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  leftIcon,
  rightIcon,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-semibold tracking-[-0.005em] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-main disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>}
      <span>{children}</span>
      {rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
    </button>
  )
}

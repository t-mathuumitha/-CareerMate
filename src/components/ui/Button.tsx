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
    'bg-[#6542C8] text-white hover:bg-[#5635B3] active:scale-[0.99] shadow-sm dark:bg-[#7C5CE0] dark:hover:bg-[#6D4CD6] disabled:bg-[#E9DFFF] disabled:text-[#6542C8]/60 dark:disabled:bg-[#2F2957] dark:disabled:text-[#B49BFF]/50',
  secondary:
    'bg-surface text-[#6542C8] border border-[#6542C8]/40 hover:bg-[#E9DFFF]/40 dark:text-[#D5C7FF] dark:border-[#9B7AEA]/50 dark:hover:bg-[#2F2957]/70 disabled:opacity-50',
  lavender:
    'bg-[#E9DFFF] text-[#6542C8] hover:bg-[#dfd0ff] dark:bg-[#2F2957] dark:text-[#D5C7FF] dark:hover:bg-[#3A326B] disabled:opacity-60',
  ghost:
    'bg-transparent text-content-secondary hover:bg-surface-muted disabled:opacity-50',
  danger:
    'bg-red-600 text-white hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600 disabled:opacity-50',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 text-xs rounded-[10px]',
  md: 'min-h-[44px] px-5 py-2.5 text-sm rounded-[12px]',
  lg: 'min-h-[48px] px-6 py-3 text-base rounded-[14px]',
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
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6542C8] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#131226] disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>}
      <span>{children}</span>
      {rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
    </button>
  )
}

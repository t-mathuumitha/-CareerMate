import React, { useId } from 'react'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  helperText?: string
  error?: string
  leftIcon?: React.ReactNode
  rightElement?: React.ReactNode
}

export function Input({
  label,
  helperText,
  error,
  leftIcon,
  rightElement,
  id,
  className = '',
  ...props
}: InputProps) {
  const generatedId = useId()
  const inputId = id || generatedId
  const errorId = `${inputId}-error`

  return (
    <div className="flex w-full flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-semibold text-content-secondary"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3.5 text-content-muted">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`min-h-[44px] w-full rounded-[12px] border bg-surface px-3.5 py-2.5 text-sm text-content-primary placeholder:text-content-muted/70 transition-colors focus:outline-none focus:ring-2 ${
            leftIcon ? 'pl-10' : ''
          } ${rightElement ? 'pr-11' : ''} ${
            error
              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
              : 'border-border-subtle focus:border-[#6542C8] focus:ring-[#6542C8]/20 dark:focus:border-[#9B7AEA] dark:focus:ring-[#9B7AEA]/25'
          } ${className}`}
          {...props}
        />
        {rightElement && (
          <span className="absolute right-3 flex items-center">{rightElement}</span>
        )}
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-red-500 dark:text-red-400">
          {error}
        </p>
      ) : (
        helperText && <p className="text-xs text-content-muted">{helperText}</p>
      )}
    </div>
  )
}

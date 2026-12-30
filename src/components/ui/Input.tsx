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
          className={`min-h-[42px] w-full rounded-lg border bg-surface px-3.5 py-2 text-sm text-content-primary placeholder:text-content-muted/75 transition-colors focus:outline-none focus:ring-2 ${
            leftIcon ? 'pl-10' : ''
          } ${rightElement ? 'pr-11' : ''} ${
            error
              ? 'border-[#8A2D36] focus:border-[#8A2D36] focus:ring-[#8A2D36]/15'
              : 'border-border-strong focus:border-accent focus:ring-accent/15'
          } ${className}`}
          {...props}
        />
        {rightElement && (
          <span className="absolute right-3 flex items-center">{rightElement}</span>
        )}
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-[#8A2D36] dark:text-[#F0C2C7]">
          {error}
        </p>
      ) : (
        helperText && <p className="text-xs text-content-muted">{helperText}</p>
      )}
    </div>
  )
}

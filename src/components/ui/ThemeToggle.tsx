import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../contexts/ThemeContext'

interface ThemeToggleProps {
  compact?: boolean
}

export function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme()

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 rounded-full border border-border-subtle bg-surface px-2.5 py-1.5 text-xs font-semibold text-content-primary shadow-sm transition-colors hover:border-border-strong hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6542C8] sm:px-3"
    >
      {isDark ? (
        <Sun className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 shrink-0 text-[#6542C8]" aria-hidden="true" />
      )}
      {!compact && <span className="hidden sm:inline">{isDark ? 'Dark' : 'Light'}</span>}
    </button>
  )
}

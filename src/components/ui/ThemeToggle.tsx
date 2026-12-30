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
      className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-xs font-medium text-content-secondary transition-colors hover:border-border-strong hover:bg-surface-muted hover:text-content-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:min-h-[36px]"
    >
      {isDark ? (
        <Sun className="h-4 w-4 shrink-0 text-[#E6C989]" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 shrink-0 text-sage-ink" aria-hidden="true" />
      )}
      {!compact && <span className="hidden sm:inline">{isDark ? 'Dark' : 'Light'}</span>}
    </button>
  )
}

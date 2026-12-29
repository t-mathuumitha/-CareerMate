import React, { createContext, useContext, useEffect, useState } from 'react'
import { apiFetch, getStoredToken } from '../services/apiClient'

export type ThemeMode = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'careermate-theme'

interface ThemeContextValue {
  theme: ThemeMode
  isDark: boolean
  setTheme: (mode: ThemeMode) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined)

function applyThemeToDocument(mode: ThemeMode) {
  const root = document.documentElement
  if (mode === 'dark') {
    root.classList.add('dark')
    root.setAttribute('data-theme', 'dark')
  } else {
    root.classList.remove('dark')
    root.setAttribute('data-theme', 'light')
  }
}

export function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    return saved === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

function persistThemeToBackend(mode: ThemeMode) {
  if (!getStoredToken()) return
  void apiFetch('/student/preferences', {
    method: 'PUT',
    body: JSON.stringify({ theme_mode: mode }),
  }).catch(() => {
    // Preserve local toggle cleanly even if network/auth is unavailable
  })
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme)

  useEffect(() => {
    applyThemeToDocument(theme)
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Storage unavailable (e.g. private browsing restrictions)
    }
  }, [theme])

  useEffect(() => {
    const handleSync = (e: Event) => {
      const mode = (e as CustomEvent<ThemeMode>).detail
      if (mode === 'light' || mode === 'dark') {
        setThemeState(mode)
      }
    }
    window.addEventListener('careermate-theme-sync', handleSync)
    return () => window.removeEventListener('careermate-theme-sync', handleSync)
  }, [])

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode)
    persistThemeToBackend(mode)
  }

  const toggleTheme = () => {
    const next: ThemeMode = theme === 'light' ? 'dark' : 'light'
    setThemeState(next)
    persistThemeToBackend(next)
  }

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

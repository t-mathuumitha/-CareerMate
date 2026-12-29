import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  apiFetch,
  getStoredRefreshToken,
  getStoredToken,
  setStoredRefreshToken,
  setStoredToken,
} from '../services/apiClient'
import { THEME_STORAGE_KEY } from './ThemeContext'
import { signInWithGooglePopup, signOutFirebase } from '../lib/firebase'
import type { AuthResponseDTO, UserDTO } from '../types/api'

interface AuthContextValue {
  user: UserDTO | null
  loading: boolean
  loginStudent: (email: string, password: string, rememberMe?: boolean) => Promise<UserDTO>
  loginWithGoogle: () => Promise<UserDTO>
  loginAdmin: (email: string, password: string) => Promise<UserDTO>
  registerStudent: (
    fullName: string,
    email: string,
    password: string,
    confirmPassword: string
  ) => Promise<UserDTO>
  refreshUser: () => Promise<UserDTO | null>
  setUser: React.Dispatch<React.SetStateAction<UserDTO | null>>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function syncThemeIfUnset(u: UserDTO) {
  try {
    const mode = u.preferences?.theme_mode
    if ((mode === 'light' || mode === 'dark') && !localStorage.getItem(THEME_STORAGE_KEY)) {
      window.dispatchEvent(new CustomEvent('careermate-theme-sync', { detail: mode }))
    }
  } catch {
    // Ignore storage restriction errors gracefully
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserDTO | null>(null)
  const [loading, setLoading] = useState<boolean>(Boolean(getStoredToken()))

  const refreshUser = useCallback(async (): Promise<UserDTO | null> => {
    const token = getStoredToken()
    if (!token && !getStoredRefreshToken()) {
      setUser(null)
      setLoading(false)
      return null
    }
    try {
      const me = await apiFetch<UserDTO>('/auth/me')
      setUser(me)
      syncThemeIfUnset(me)
      return me
    } catch {
      setStoredToken(null)
      setStoredRefreshToken(null)
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshUser()
  }, [refreshUser])

  const loginStudent = async (
    email: string,
    password: string,
    rememberMe = false
  ): Promise<UserDTO> => {
    const res = await apiFetch<AuthResponseDTO>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, remember_me: rememberMe }),
    })
    setStoredToken(res.access_token)
    setStoredRefreshToken(res.refresh_token || null)
    setUser(res.user)
    syncThemeIfUnset(res.user)
    return res.user
  }

  const loginWithGoogle = async (): Promise<UserDTO> => {
    const credential = await signInWithGooglePopup()
    const idToken = await credential.user.getIdToken()
    const res = await apiFetch<AuthResponseDTO>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ id_token: idToken }),
    })
    setStoredToken(res.access_token)
    setStoredRefreshToken(res.refresh_token || null)
    setUser(res.user)
    syncThemeIfUnset(res.user)
    return res.user
  }

  const loginAdmin = async (email: string, password: string): Promise<UserDTO> => {
    const res = await apiFetch<AuthResponseDTO>('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, remember_me: false }),
    })
    setStoredToken(res.access_token)
    setStoredRefreshToken(res.refresh_token || null)
    setUser(res.user)
    syncThemeIfUnset(res.user)
    return res.user
  }

  const registerStudent = async (
    fullName: string,
    email: string,
    password: string,
    confirmPassword: string
  ): Promise<UserDTO> => {
    const res = await apiFetch<AuthResponseDTO>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        full_name: fullName,
        email,
        password,
        confirm_password: confirmPassword,
      }),
    })
    setStoredToken(res.access_token)
    setStoredRefreshToken(res.refresh_token || null)
    setUser(res.user)
    syncThemeIfUnset(res.user)
    return res.user
  }

  const logout = async (): Promise<void> => {
    const refreshTok = getStoredRefreshToken()
    try {
      if (getStoredToken()) {
        await apiFetch('/auth/logout', {
          method: 'POST',
          body: refreshTok ? JSON.stringify({ refresh_token: refreshTok }) : undefined,
        })
      }
    } catch {
      // Clear local session regardless of network failure
    } finally {
      void signOutFirebase().catch(() => undefined)
      setStoredToken(null)
      setStoredRefreshToken(null)
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginStudent,
        loginWithGoogle,
        loginAdmin,
        registerStudent,
        refreshUser,
        setUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

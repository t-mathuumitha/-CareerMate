export const TOKEN_STORAGE_KEY = 'careermate-access-token'
export const REFRESH_TOKEN_STORAGE_KEY = 'careermate-refresh-token'

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '/api/v1'

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export function safeExternalHref(rawUrl?: string | null): string | null {
  if (!rawUrl || !rawUrl.trim()) return null
  try {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString()
    }
    return null
  } catch {
    return null
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore storage quota / privacy mode errors gracefully.
  }
}

export function getStoredRefreshToken(): string | null {
  try {
    return localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setStoredRefreshToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token)
    } else {
      localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore storage quota / privacy mode errors gracefully.
  }
}

async function tryRefreshTokens(): Promise<string | null> {
  const refresh = getStoredRefreshToken()
  if (!refresh) return null
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refresh }),
    })
    if (!res.ok) {
      setStoredRefreshToken(null)
      return null
    }
    const payload = (await res.json()) as { access_token?: string; refresh_token?: string | null }
    if (payload.access_token) {
      setStoredToken(payload.access_token)
      if (payload.refresh_token) {
        setStoredRefreshToken(payload.refresh_token)
      }
      return payload.access_token
    }
    return null
  } catch {
    return null
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const buildHeaders = (tok: string | null) => {
    const h = new Headers(options.headers || {})
    if (!(options.body instanceof FormData) && !h.has('Content-Type')) {
      h.set('Content-Type', 'application/json')
    }
    if (tok && !h.has('Authorization')) {
      h.set('Authorization', `Bearer ${tok}`)
    }
    return h
  }

  let response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: buildHeaders(getStoredToken()),
  })

  if (
    response.status === 401 &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/admin/login') &&
    !path.startsWith('/auth/register') &&
    !path.startsWith('/auth/refresh') &&
    getStoredRefreshToken()
  ) {
    const refreshedAccess = await tryRefreshTokens()
    if (refreshedAccess) {
      response = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers: buildHeaders(refreshedAccess),
      })
    }
  }

  if (!response.ok) {
    let detail = `Request failed (${response.status})`
    try {
      const payload = await response.json()
      if (typeof payload?.detail === 'string') {
        detail = payload.detail
      } else if (Array.isArray(payload?.detail) && payload.detail[0]?.msg) {
        detail = payload.detail[0].msg
      }
    } catch {
      // Fallback to status message cleanly
    }
    throw new ApiError(detail, response.status)
  }

  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}

export async function apiDownload(path: string, filename: string): Promise<void> {
  const token = getStoredToken()
  const headers = new Headers()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  const response = await fetch(`${API_BASE}${path}`, { headers })
  if (!response.ok) {
    throw new ApiError(`Download failed (${response.status})`, response.status)
  }
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { Button, Input, Logo, ThemeToggle } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'

export function LoginPage() {
  const { loginStudent, loginWithGoogle } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const handleGoogleSignIn = async () => {
    setError(null)
    setGoogleLoading(true)
    try {
      const loggedUser = await loginWithGoogle()
      showToast(`Welcome back, ${loggedUser.full_name}!`, 'success')
      if (loggedUser.role === 'admin') {
        navigate('/admin/dashboard')
      } else if (loggedUser.profile && !loggedUser.profile.onboarding_completed && !loggedUser.profile.selected_career_role_id) {
        navigate('/onboarding')
      } else {
        navigate('/dashboard')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in with Google.')
    } finally {
      setGoogleLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const loggedUser = await loginStudent(email.trim(), password, rememberMe)
      showToast(`Welcome back, ${loggedUser.full_name}!`, 'success')
      if (loggedUser.profile && !loggedUser.profile.onboarding_completed && !loggedUser.profile.selected_career_role_id) {
        navigate('/onboarding')
      } else {
        navigate('/dashboard')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-surface-main lg:grid-cols-12">
      {/* Left Brand Panel (Figma Page 03 & Page 11) */}
      <div className="flex flex-col justify-between bg-gradient-to-br from-[#6542C8] to-[#5233AA] p-6 text-white sm:p-10 lg:col-span-5">
        <Link to="/">
          <Logo size="md" variant="hero" />
        </Link>

        <div className="my-6 space-y-5">
          <span className="inline-block rounded-full bg-[#FFF0C2] px-3 py-1 text-xs font-bold text-[#242344]">
            Internship Era: ON 🔥
          </span>
          <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
            Welcome back, future QA Engineer!
          </h1>
          <p className="text-sm text-[#E9DFFF]">
            Pick up your journey where you left off — your roadmap and skill gap evidence are waiting.
          </p>

          <div className="hidden space-y-3 pt-2 sm:block">
            <div className="rounded-xl bg-[#FFF0C2] px-4 py-3 text-xs font-bold text-[#242344]">
              🔥 Keep your daily streak alive
            </div>
            <div className="rounded-xl bg-[#B9C8FF] px-4 py-3 text-xs font-bold text-[#242344]">
              🎯 Check your latest skill gap results
            </div>
            <div className="rounded-xl bg-[#D9F4E8] px-4 py-3 text-xs font-bold text-[#175A3E]">
              🗺️ Continue your learning roadmap
            </div>
          </div>
        </div>

        <p className="hidden text-xs text-[#E9DFFF]/80 lg:block">Your Future. Your Journey. Your Era.</p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:col-span-7">
        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="flex items-center justify-between">
            <Link to="/" className="text-xs font-semibold text-[#6542C8] hover:underline dark:text-[#B49BFF]">
              ← Back to Home
            </Link>
            <ThemeToggle />
          </div>

          <div>
            <h2 className="text-2xl font-extrabold text-content-primary">Login to CareerMate</h2>
            <p className="mt-1 text-sm text-content-secondary">Good to see you again!</p>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-700 dark:bg-red-950/50 dark:text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="University Email"
              type="email"
              placeholder="name@university.ac.lk"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
              required
            />
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                  className="text-content-muted hover:text-content-primary"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              required
            />

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-content-secondary">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-border-strong accent-[#6542C8]"
                />
                Remember Me
              </label>
              <span className="text-content-muted">Use Admin portal for staff access</span>
            </div>

            <Button type="submit" fullWidth size="lg" disabled={submitting || googleLoading}>
              {submitting ? 'Signing In...' : 'Login'}
            </Button>
          </form>

          <div className="space-y-3">
            <div className="flex items-center gap-3 text-xs text-content-muted">
              <span className="h-px flex-1 bg-border-subtle" />
              <span>or</span>
              <span className="h-px flex-1 bg-border-subtle" />
            </div>
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={submitting || googleLoading}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-border-strong bg-surface-card px-4 py-3 text-sm font-semibold text-content-primary transition hover:border-[#6542C8] hover:bg-surface-muted disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.14-4.06 1.14-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24z" />
                <path fill="#FBBC05" d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.62H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4.01-3.1z" />
                <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77z" />
              </svg>
              <span>{googleLoading ? 'Connecting to Google...' : 'Continue with Google (Optional)'}</span>
            </button>
          </div>

          {import.meta.env.DEV &&
            import.meta.env.VITE_ENABLE_DEMO_AUTOFILL === 'true' &&
            import.meta.env.VITE_DEMO_STUDENT_EMAIL &&
            import.meta.env.VITE_DEMO_STUDENT_PASSWORD && (
              <div className="rounded-2xl border border-border-subtle bg-surface-muted p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-content-primary">Local Development Demo Student</p>
                    <p className="text-content-muted">Enabled explicitly for local development testing</p>
                  </div>
                  <Button
                    variant="lavender"
                    size="sm"
                    onClick={() => {
                      setEmail(String(import.meta.env.VITE_DEMO_STUDENT_EMAIL || ''))
                      setPassword(String(import.meta.env.VITE_DEMO_STUDENT_PASSWORD || ''))
                    }}
                  >
                    Fill Demo Student
                  </Button>
                </div>
              </div>
            )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-content-secondary">
            <span>
              New to CareerMate?{' '}
              <Link to="/register" className="font-bold text-[#6542C8] hover:underline dark:text-[#B49BFF]">
                Register
              </Link>
            </span>
            <Link to="/admin/login" className="font-semibold text-content-muted hover:text-[#6542C8] dark:hover:text-[#B49BFF]">
              Admin Login →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

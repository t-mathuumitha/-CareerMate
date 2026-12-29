import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react'
import { Button, Input, ThemeToggle } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'

export function AdminLoginPage() {
  const { loginAdmin } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await loginAdmin(email.trim(), password)
      showToast('Signed in to CareerMate Admin Console.', 'success')
      navigate('/admin')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in as administrator.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-surface-main lg:grid-cols-12">
      {/* Dark Admin Brand Panel (Figma Page 09) */}
      <div className="flex flex-col justify-between bg-[#242344] p-6 text-white sm:p-10 lg:col-span-5">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sm font-extrabold text-[#6542C8]">
            C
          </span>
          <span className="text-lg font-extrabold tracking-tight">CareerMate</span>
        </Link>

        <div className="my-8 space-y-5">
          <span className="inline-block rounded-full bg-[#6542C8]/60 px-3 py-1 text-xs font-semibold text-[#E9DFFF]">
            Admin Console
          </span>
          <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
            Manage the data behind every student's skill-gap analysis.
          </h1>
          <p className="text-sm text-[#D4D0EC]">
            Job descriptions, industry skills, assessments, and learning resources — all reviewed in one place.
          </p>

          <div className="space-y-3 pt-2 text-xs font-semibold">
            <div className="rounded-xl bg-[#6542C8] px-4 py-3">📄 Collect & upload QA job descriptions</div>
            <div className="rounded-xl bg-[#6542C8] px-4 py-3">🧩 Review & approve industry skill weights</div>
            <div className="rounded-xl bg-[#6542C8] px-4 py-3">📝 Maintain the assessment question bank</div>
          </div>
        </div>

        <p className="text-xs text-[#A19CC4]">CareerMate 💜 · Your Future. Your Journey. Your Era.</p>
      </div>

      {/* Form Panel */}
      <div className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:col-span-7">
        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="flex items-center justify-between">
            <Link to="/login" className="text-xs font-semibold text-[#6542C8] hover:underline dark:text-[#B49BFF]">
              ← Student Login
            </Link>
            <ThemeToggle />
          </div>

          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9DFFF] px-3 py-1 text-[11px] font-bold text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]">
              <ShieldCheck className="h-3.5 w-3.5" /> Administrator access
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-content-primary">Admin Login</h2>
            <p className="mt-1 text-sm text-content-secondary">Sign in with your administrator account.</p>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-700 dark:bg-red-950/50 dark:text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Admin Email"
              type="email"
              placeholder="admin@careermate.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
              required
            />
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter administrator password"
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
            <Button type="submit" fullWidth size="lg" disabled={submitting}>
              {submitting ? 'Authenticating...' : 'Login to Admin Console'}
            </Button>
          </form>

          {import.meta.env.DEV &&
            import.meta.env.VITE_ENABLE_DEMO_AUTOFILL === 'true' &&
            import.meta.env.VITE_DEMO_ADMIN_EMAIL &&
            import.meta.env.VITE_DEMO_ADMIN_PASSWORD && (
              <div className="rounded-2xl border border-border-subtle bg-surface-muted p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-content-primary">Local Development Demo Admin</p>
                    <p className="text-content-muted">Enabled explicitly for local development testing</p>
                  </div>
                  <Button
                    variant="lavender"
                    size="sm"
                    onClick={() => {
                      setEmail(String(import.meta.env.VITE_DEMO_ADMIN_EMAIL || ''))
                      setPassword(String(import.meta.env.VITE_DEMO_ADMIN_PASSWORD || ''))
                    }}
                  >
                    Fill Demo Admin
                  </Button>
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  )
}

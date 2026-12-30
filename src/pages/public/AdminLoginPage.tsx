import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ClipboardList, Eye, EyeOff, FileText, Lock, Mail, ShieldCheck, SlidersHorizontal } from 'lucide-react'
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
      {/* Dark Charcoal-Sage Admin Brand Panel */}
      <div className="flex flex-col justify-between bg-[#20352C] p-6 text-[#FFFFFF] sm:p-10 lg:col-span-5 lg:p-12">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="font-editorial inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#174B3A] text-base font-semibold text-[#FFFFFF]">
            C
          </span>
          <span className="font-editorial text-xl font-semibold tracking-tight text-[#FFFFFF]">
            CareerMate
          </span>
        </Link>

        <div className="my-8 space-y-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#83A98C]">
            Admin Console
          </p>
          <h1 className="font-editorial text-3xl font-semibold leading-tight sm:text-4xl">
            Manage the data behind every student’s skill-gap analysis.
          </h1>
          <p className="max-w-sm text-sm leading-relaxed text-[#EBD6A5]/85">
            Job descriptions, industry skills, assessments, and learning resources — reviewed and
            maintained in one structured console.
          </p>

          <ul className="space-y-3 border-t border-white/12 pt-5 text-xs font-medium text-[#EBD6A5]">
            <li className="flex items-center gap-2.5">
              <FileText className="h-4 w-4 shrink-0 text-[#83A98C]" />
              <span>Collect and upload QA job descriptions</span>
            </li>
            <li className="flex items-center gap-2.5">
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#83A98C]" />
              <span>Review and approve industry skill weights</span>
            </li>
            <li className="flex items-center gap-2.5">
              <ClipboardList className="h-4 w-4 shrink-0 text-[#83A98C]" />
              <span>Maintain the assessment question bank</span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-[#EBD6A5]/70">CareerMate · Administration Portal</p>
      </div>

      {/* Form Panel */}
      <div className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:col-span-7">
        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="flex items-center justify-between">
            <Link to="/login" className="text-xs font-semibold text-accent-text hover:underline">
              ← Student Login
            </Link>
            <ThemeToggle />
          </div>

          <div>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-sage-wash px-2.5 py-1 text-[11px] font-semibold text-sage-ink">
              <ShieldCheck className="h-3.5 w-3.5" /> Administrator access
            </span>
            <h2 className="font-editorial mt-3 text-3xl font-semibold tracking-tight text-content-primary">
              Admin Login
            </h2>
            <p className="mt-1.5 text-sm text-content-secondary">
              Sign in with your administrator account.
            </p>
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-[#E4BFC3] bg-[#F8E9EA] px-4 py-3 text-xs font-semibold text-[#174B3A] dark:border-[#5A3237] dark:bg-[#382023] dark:text-[#F0C2C7]">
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
              <div className="rounded-xl border border-border-subtle bg-surface-muted p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-content-primary">Local Development Demo Admin</p>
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

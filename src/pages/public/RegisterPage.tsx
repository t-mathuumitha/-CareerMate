import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle2, Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
import { Button, Input, Logo, ThemeToggle } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'

export function RegisterPage() {
  const { registerStudent } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.')
      return
    }
    if (!email.includes('@')) {
      setError('Please enter a valid university email address.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      await registerStudent(fullName.trim(), email.trim(), password, confirmPassword)
      showToast('Account created! Complete your profile setup.', 'success')
      navigate('/onboarding')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register account.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-surface-main lg:grid-cols-12">
      {/* Left Brand Panel — Solid Deep Burgundy */}
      <div className="flex flex-col justify-between bg-[#174B3A] p-6 text-[#FFFFFF] sm:p-10 lg:col-span-5 lg:p-12">
        <div className="flex items-center justify-between">
          <Link to="/">
            <Logo size="md" variant="hero" />
          </Link>
        </div>

        <div className="my-8 space-y-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#EBD6A5]">
            New Student Account
          </p>
          <h1 className="font-editorial text-3xl font-semibold leading-tight sm:text-4xl">
            Create your CareerMate account.
          </h1>
          <p className="max-w-sm text-sm leading-relaxed text-[#FFFFFF]/82">
            Build clear, evidence-backed readiness for your target IT role with structured
            assessments and transparent skill weighting.
          </p>

          <ul className="space-y-3 border-t border-white/15 pt-5 text-xs font-medium text-[#FFFFFF]/90">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#EBD6A5]" />
              <span>Assess your QA Engineer skills across key categories</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#EBD6A5]" />
              <span>Inspect weighted industry skill gaps with honest status labels</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#EBD6A5]" />
              <span>Earn XP, streaks, and milestones as you improve</span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-[#EBD6A5]/75">
          CareerMate · Evidence-based career readiness
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:col-span-7">
        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="flex items-center justify-between">
            <Link to="/login" className="text-xs font-semibold text-accent-text hover:underline">
              ← Back to Login
            </Link>
            <ThemeToggle />
          </div>

          <div>
            <h2 className="font-editorial text-3xl font-semibold tracking-tight text-content-primary">
              Get started
            </h2>
            <p className="mt-1.5 text-sm text-content-secondary">
              Create your student account to begin onboarding.
            </p>
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-[#E4BFC3] bg-[#F8E9EA] px-4 py-3 text-xs font-semibold text-[#174B3A] dark:border-[#5A3237] dark:bg-[#382023] dark:text-[#F0C2C7]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full Name"
              placeholder="e.g. Nimali Perera"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              leftIcon={<User className="h-4 w-4" />}
              required
            />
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
              placeholder="At least 8 characters"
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
            <Input
              label="Confirm Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
              required
            />

            <Button type="submit" fullWidth size="lg" disabled={submitting}>
              {submitting ? 'Creating Account...' : 'Create Account'}
            </Button>
          </form>

          <p className="border-t border-border-subtle pt-4 text-center text-xs text-content-secondary">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-accent-text hover:underline">
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

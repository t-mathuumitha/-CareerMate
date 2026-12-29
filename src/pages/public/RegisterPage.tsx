import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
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
      {/* Left Brand Panel (Figma Page 03 Split) */}
      <div className="flex flex-col justify-between bg-gradient-to-br from-[#6542C8] to-[#5233AA] p-6 text-white sm:p-10 lg:col-span-5">
        <div className="flex items-center justify-between">
          <Link to="/">
            <Logo size="md" variant="hero" />
          </Link>
        </div>

        <div className="my-8 space-y-5">
          <span className="inline-block rounded-full bg-[#FFF0C2] px-3 py-1 text-xs font-bold text-[#242344]">
            Internship Era: ON 🔥
          </span>
          <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
            Create your CareerMate account
          </h1>
          <p className="text-sm text-[#E9DFFF]">
            Join university students building clear, evidence-backed readiness for IT roles.
          </p>

          <div className="space-y-3 pt-2">
            <div className="rounded-xl bg-[#9B7AEA]/40 px-4 py-3 text-xs font-semibold backdrop-blur-sm">
              🎯 Assess your QA Engineer skills
            </div>
            <div className="rounded-xl bg-[#B9C8FF] px-4 py-3 text-xs font-bold text-[#242344]">
              🔍 See your industry skill gaps
            </div>
            <div className="rounded-xl bg-[#FFF0C2] px-4 py-3 text-xs font-bold text-[#242344]">
              🏅 Earn XP, streaks and badges
            </div>
          </div>
        </div>

        <p className="text-xs text-[#E9DFFF]/80">Your Future. Your Journey. Your Era.</p>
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
            <h2 className="text-2xl font-extrabold text-content-primary">Hey, Future Professional! 👋</h2>
            <p className="mt-1 text-sm text-content-secondary">Create your student account to get started.</p>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-700 dark:bg-red-950/50 dark:text-red-200">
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

          <p className="text-center text-xs text-content-secondary">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#6542C8] hover:underline dark:text-[#B49BFF]">
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Map,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Users,
} from 'lucide-react'
import {
  CareerProgressionVisual,
  EmeraldBackgroundCurves,
} from '../../components/auth/CareerProgressionVisual'
import { useAuth } from '../../contexts/AuthContext'
import { useTheme } from '../../contexts/ThemeContext'
import { useToast } from '../../contexts/ToastContext'

type LoginMode = 'student' | 'admin'

interface LoginPageProps {
  initialMode?: LoginMode
}

function CareerMateEmblem({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const boxClass =
    size === 'lg'
      ? 'h-12 w-12 rounded-xl text-xl'
      : size === 'sm'
        ? 'h-8 w-8 rounded-lg text-sm'
        : 'h-10 w-10 rounded-xl text-lg'

  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" aria-hidden="true">
      <span
        className={`font-editorial inline-flex items-center justify-center bg-accent font-bold text-[#FFFFFF] shadow-[0_6px_16px_-6px_rgba(23,75,58,0.45)] ${boxClass}`}
      >
        C
      </span>
      <svg
        viewBox="0 0 28 16"
        className={
          size === 'lg'
            ? 'absolute -right-2 -top-2 h-4 w-7 rotate-[10deg]'
            : 'absolute -right-1.5 -top-1.5 h-3.5 w-6 rotate-[10deg]'
        }
        fill="none"
      >
        <path d="M14 1L27 6.5L14 12L1 6.5L14 1Z" fill="#D6AD62" />
        <path d="M14 2L25 6.5L14 11L3 6.5L14 2Z" fill="#EBD6A5" fillOpacity="0.45" />
        <path d="M24 7.5V13" stroke="#D6AD62" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="24" cy="13.5" r="1.4" fill="#D6AD62" />
      </svg>
    </span>
  )
}

export function LoginPage({ initialMode = 'student' }: LoginPageProps) {
  const { loginStudent, loginAdmin, loginWithGoogle } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [mode, setMode] = useState<LoginMode>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const handleModeChange = (nextMode: LoginMode) => {
    if (nextMode === mode) return
    setMode(nextMode)
    setError(null)
  }

  const handleGoogleSignIn = async () => {
    setError(null)
    setGoogleLoading(true)
    try {
      const loggedUser = await loginWithGoogle()
      showToast(`Welcome back, ${loggedUser.full_name}!`, 'success')
      if (loggedUser.role === 'admin') {
        navigate('/admin')
      } else if (
        loggedUser.profile &&
        !loggedUser.profile.onboarding_completed &&
        !loggedUser.profile.selected_career_role_id
      ) {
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
      if (mode === 'admin') {
        await loginAdmin(email.trim(), password)
        showToast('Signed in to CareerMate Admin Console.', 'success')
        navigate('/admin')
      } else {
        const loggedUser = await loginStudent(email.trim(), password, rememberMe)
        showToast(`Welcome back, ${loggedUser.full_name}!`, 'success')
        if (loggedUser.role === 'admin') {
          navigate('/admin')
        } else if (
          loggedUser.profile &&
          !loggedUser.profile.onboarding_completed &&
          !loggedUser.profile.selected_career_role_id
        ) {
          navigate('/onboarding')
        } else {
          navigate('/dashboard')
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : mode === 'admin'
            ? 'Unable to sign in as administrator.'
            : 'Unable to sign in.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const isBusy = submitting || googleLoading

  const showStudentDemo =
    mode === 'student' &&
    import.meta.env.DEV &&
    import.meta.env.VITE_ENABLE_DEMO_AUTOFILL === 'true' &&
    Boolean(import.meta.env.VITE_DEMO_STUDENT_EMAIL) &&
    Boolean(import.meta.env.VITE_DEMO_STUDENT_PASSWORD)

  const showAdminDemo =
    mode === 'admin' &&
    import.meta.env.DEV &&
    import.meta.env.VITE_ENABLE_DEMO_AUTOFILL === 'true' &&
    Boolean(import.meta.env.VITE_DEMO_ADMIN_EMAIL) &&
    Boolean(import.meta.env.VITE_DEMO_ADMIN_PASSWORD)

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-surface-main text-content-primary transition-colors duration-200">
      {/* Official Emerald Growth Curved Backdrop */}
      <EmeraldBackgroundCurves />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[1380px] flex-col px-4 py-5 sm:px-8 sm:py-6 lg:px-12 lg:py-7">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center gap-3 whitespace-nowrap">
            <CareerMateEmblem size="md" />
            <span className="font-editorial text-xl font-bold tracking-tight text-content-primary">
              Career<span className="text-accent-text">Mate</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/home"
              className="hidden items-center gap-1 whitespace-nowrap rounded-full border border-border-subtle bg-surface/80 px-3.5 py-1.5 text-xs font-semibold text-content-primary backdrop-blur-sm transition hover:border-border-strong hover:bg-surface sm:inline-flex"
            >
              Overview
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={isDark}
              className="inline-flex h-9 items-center gap-1 rounded-full border border-border-strong bg-surface/90 p-1 shadow-card backdrop-blur-md transition hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span
                className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                  !isDark
                    ? 'bg-accent text-[#EBD6A5]'
                    : 'text-content-muted'
                }`}
              >
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span
                className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                  isDark
                    ? 'bg-accent text-[#EBD6A5]'
                    : 'text-content-muted'
                }`}
              >
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>
          </div>
        </header>

        {/* Main Asymmetric Composition */}
        <main className="my-auto grid grid-cols-1 items-center gap-10 py-6 sm:py-8 lg:grid-cols-12 lg:gap-8 lg:py-4">
          {/* LEFT / Hero Visual (order-2 on mobile so login form is immediately visible) */}
          <section className="order-2 flex flex-col justify-between gap-7 lg:order-1 lg:col-span-7 lg:pr-6">
            <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12 md:gap-6">
              <div className="space-y-5 md:col-span-6 lg:col-span-6">
                <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-text">
                  <span className="h-px w-6 bg-gold" aria-hidden="true" />
                  Career Readiness Platform
                </div>

                <h1 className="font-editorial text-[36px] font-bold leading-[1.06] tracking-[-0.02em] text-content-primary sm:text-[46px] lg:text-[52px]">
                  Plan. Prepare.{' '}
                  <span className="relative inline-block text-accent-text">
                    Progress.
                    <svg
                      viewBox="0 0 220 14"
                      className="absolute -bottom-1.5 left-0 w-full"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M 2 9 C 60 3, 145 2, 218 8"
                        fill="none"
                        stroke="#D6AD62"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h1>

                <p className="max-w-sm text-sm leading-relaxed text-content-secondary sm:text-[15px]">
                  Assess your skills, match weighted industry requirements, and follow a clear
                  roadmap built around real evidence.
                </p>

                <ul className="flex flex-col gap-2.5 pt-1">
                  <li className="inline-flex w-fit items-center gap-2.5 rounded-full border border-border-subtle bg-surface/80 px-3.5 py-2 text-xs font-semibold text-content-primary backdrop-blur-sm transition hover:border-border-strong">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent-wash text-accent-text">
                      <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    Skill Assessment
                  </li>
                  <li className="inline-flex w-fit items-center gap-2.5 rounded-full border border-border-subtle bg-surface/80 px-3.5 py-2 text-xs font-semibold text-content-primary backdrop-blur-sm transition hover:border-border-strong">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent-wash text-accent-text">
                      <Target className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    Industry Match
                  </li>
                  <li className="inline-flex w-fit items-center gap-2.5 rounded-full border border-border-subtle bg-surface/80 px-3.5 py-2 text-xs font-semibold text-content-primary backdrop-blur-sm transition hover:border-border-strong">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent-wash text-accent-text">
                      <Map className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    Personalised Roadmap
                  </li>
                </ul>
              </div>

              <div className="md:col-span-6 lg:col-span-6">
                <CareerProgressionVisual />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 rounded-2xl border border-border-subtle bg-surface/75 px-5 py-3 text-xs font-semibold text-content-primary backdrop-blur-md sm:w-fit sm:justify-start">
              <span className="inline-flex items-center gap-2">
                <Users className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                Built for Students &amp; Staff
              </span>
              <span className="hidden h-3.5 w-px bg-border-strong sm:inline-block" aria-hidden="true" />
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                Secure &amp; Reliable
              </span>
              <span className="hidden h-3.5 w-px bg-border-strong sm:inline-block" aria-hidden="true" />
              <span className="inline-flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                Evidence-Backed Growth
              </span>
            </div>
          </section>

          {/* RIGHT / Glass-Inspired Login Panel (order-1 on mobile) */}
          <section className="order-1 w-full lg:order-2 lg:col-span-5 lg:justify-self-end">
            <div className="relative mx-auto w-full max-w-[440px] rounded-[24px] border border-border-subtle bg-surface/88 p-6 shadow-float backdrop-blur-xl transition-colors dark:border-border-strong dark:bg-surface/90 sm:p-8">
              <span
                className="pointer-events-none absolute inset-x-10 top-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#D6AD62]/75 to-transparent"
                aria-hidden="true"
              />

              <div className="flex flex-col items-center text-center">
                <CareerMateEmblem size="lg" />
                <h2 className="font-editorial mt-3.5 text-[28px] font-bold leading-tight tracking-tight text-content-primary">
                  Welcome Back!
                </h2>
                <p className="mt-1 text-xs text-content-secondary sm:text-sm">
                  {mode === 'admin'
                    ? 'Sign in to manage CareerMate frameworks & assessments'
                    : 'Sign in to continue your career journey'}
                </p>
              </div>

              {/* Student / Admin Role Switcher Pill */}
              <div
                role="tablist"
                aria-label="Account sign-in type"
                className="mt-6 grid grid-cols-2 gap-1 rounded-full border border-border-subtle bg-surface-main/90 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'student'}
                  onClick={() => handleModeChange('student')}
                  className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full px-3 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    mode === 'student'
                      ? 'bg-accent text-[#FFFFFF] shadow-xs'
                      : 'text-content-secondary hover:text-content-primary'
                  }`}
                >
                  <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Student Login</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'admin'}
                  onClick={() => handleModeChange('admin')}
                  className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full px-3 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    mode === 'admin'
                      ? 'bg-accent text-[#FFFFFF] shadow-xs'
                      : 'text-content-secondary hover:text-content-primary'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Admin Login</span>
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-[#E4BFC3] bg-[#F8E9EA] px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-[#842632] dark:border-[#5A3237] dark:bg-[#382023] dark:text-[#F0C2C7]"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                <div>
                  <label htmlFor="cm-login-email" className="sr-only">
                    {mode === 'admin' ? 'Administrator email address' : 'University email address'}
                  </label>
                  <div className="relative flex items-center">
                    <Mail
                      className="pointer-events-none absolute left-3.5 h-4 w-4 text-content-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="cm-login-email"
                      type="email"
                      autoComplete="email"
                      placeholder={
                        mode === 'admin' ? 'admin@careermate.edu' : 'Enter your university email'
                      }
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="min-h-[46px] w-full rounded-xl border border-border-strong bg-surface pl-10 pr-4 text-sm text-content-primary placeholder:text-content-muted transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cm-login-password" className="sr-only">
                    Password
                  </label>
                  <div className="relative flex items-center">
                    <Lock
                      className="pointer-events-none absolute left-3.5 h-4 w-4 text-content-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="cm-login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder={
                        mode === 'admin' ? 'Enter administrator password' : 'Enter your password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="min-h-[46px] w-full rounded-xl border border-border-strong bg-surface pl-10 pr-11 text-sm text-content-primary placeholder:text-content-muted transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-content-muted transition hover:bg-surface-muted hover:text-content-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {mode === 'student' && (
                  <div className="flex items-center justify-between px-0.5 pt-0.5 text-xs">
                    <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-content-secondary">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-border-strong accent-accent"
                      />
                      Remember Me
                    </label>
                    <Link
                      to="/admin/login"
                      className="font-medium text-accent-text transition hover:underline"
                    >
                      Staff portal
                    </Link>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isBusy}
                  className="group mt-1 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-[#FFFFFF] shadow-[0_10px_22px_-8px_rgba(23,75,58,0.55)] transition-all duration-150 hover:bg-accent-hover active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-65"
                >
                  <span>
                    {submitting
                      ? mode === 'admin'
                        ? 'Authenticating...'
                        : 'Signing In...'
                      : 'Sign In'}
                  </span>
                  {!submitting && (
                    <ArrowRight
                      className="h-4 w-4 text-[#EBD6A5] transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </form>

              {mode === 'student' && (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center gap-3 text-[11px] font-medium text-content-muted">
                    <span className="h-px flex-1 bg-border-subtle" />
                    <span>or</span>
                    <span className="h-px flex-1 bg-border-subtle" />
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleGoogleSignIn()}
                    disabled={isBusy}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-full border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-content-primary transition hover:border-accent hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.14-4.06 1.14-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.62H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4.01-3.1z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.77c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77z"
                      />
                    </svg>
                    <span>
                      {googleLoading ? 'Connecting to Google...' : 'Continue with Google'}
                    </span>
                  </button>
                </div>
              )}

              {showStudentDemo && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-muted px-3.5 py-2.5 text-xs">
                  <span className="font-medium text-content-primary">
                    Local Dev Demo Student
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail(String(import.meta.env.VITE_DEMO_STUDENT_EMAIL || ''))
                      setPassword(String(import.meta.env.VITE_DEMO_STUDENT_PASSWORD || ''))
                    }}
                    className="rounded-lg border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-semibold text-accent-text transition hover:bg-accent hover:text-[#FFFFFF]"
                  >
                    Fill Demo
                  </button>
                </div>
              )}

              {showAdminDemo && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-muted px-3.5 py-2.5 text-xs">
                  <span className="font-medium text-content-primary">
                    Local Dev Demo Admin
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail(String(import.meta.env.VITE_DEMO_ADMIN_EMAIL || ''))
                      setPassword(String(import.meta.env.VITE_DEMO_ADMIN_PASSWORD || ''))
                    }}
                    className="rounded-lg border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-semibold text-accent-text transition hover:bg-accent hover:text-[#FFFFFF]"
                  >
                    Fill Demo
                  </button>
                </div>
              )}

              <div className="mt-5 flex flex-col items-center gap-2 border-t border-border-subtle pt-4 text-center text-xs text-content-secondary">
                {mode === 'student' ? (
                  <p>
                    Don&apos;t have an account?{' '}
                    <Link
                      to="/register"
                      className="font-semibold text-accent-text transition hover:underline"
                    >
                      Register
                    </Link>
                  </p>
                ) : (
                  <p className="text-[11px] text-content-muted">
                    Protected administrator access ·{' '}
                    <button
                      type="button"
                      onClick={() => handleModeChange('student')}
                      className="font-semibold text-accent-text hover:underline"
                    >
                      Switch to Student Login
                    </button>
                  </p>
                )}

                <Link
                  to="/home"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-content-muted transition hover:text-accent-text sm:hidden"
                >
                  Explore platform overview
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}

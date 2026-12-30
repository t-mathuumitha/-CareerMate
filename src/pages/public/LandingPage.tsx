import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Menu,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react'
import { Button, Logo, ThemeToggle } from '../../components/ui'

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Assess Your Skills',
    desc: 'Complete a competency-mapped QA Engineer assessment spanning objective and scenario-based questions across core skill categories.',
  },
  {
    step: '02',
    title: 'Discover Your Skill Gaps',
    desc: 'Compare demonstrated assessment evidence against weighted industry requirements—with unassessed skills clearly kept separate from missing skills.',
  },
  {
    step: '03',
    title: 'Follow Your Learning Roadmap',
    desc: 'Work through a prioritized study pathway paired with curated external learning resources, notes, resume checks, and mock interviews.',
  },
]

const FEATURES = [
  {
    title: 'Role-Based Skill Assessment',
    desc: 'Objective and scenario-based QA questions mapped directly to skills, targets, and competency tiers.',
    icon: <ClipboardCheck className="h-4 w-4 text-accent-text" />,
  },
  {
    title: 'Industry Skill Analysis',
    desc: 'Skill weights grounded in collected QA job descriptions using frequency, recency, and emphasis.',
    icon: <Cpu className="h-4 w-4 text-accent-text" />,
  },
  {
    title: 'Evidence-Backed Gap Analysis',
    desc: 'Distinguishes Strong, Good, Needs Improvement, Missing Skill, and Not Yet Assessed accurately.',
    icon: <Search className="h-4 w-4 text-accent-text" />,
  },
  {
    title: 'Two Separate Readiness Metrics',
    desc: 'Industry Skill Match and Career Readiness Score are calculated and presented independently.',
    icon: <BarChart3 className="h-4 w-4 text-accent-text" />,
  },
  {
    title: 'Personalized Learning Roadmap',
    desc: 'Prioritizes study milestones by your highest-weight skill gaps and preserves completed progress.',
    icon: <BookOpen className="h-4 w-4 text-accent-text" />,
  },
  {
    title: 'Progress & Consistency Tracking',
    desc: 'Track assessment history, streaks, XP, and earned milestones across multiple reassessments.',
    icon: <Award className="h-4 w-4 text-accent-text" />,
  },
]

const SNAPSHOT_PREVIEW = [
  { label: 'Manual Testing', pct: 82, tier: 'Strong', barClass: 'bg-[#174B3A] dark:bg-[#82A386]' },
  { label: 'API Testing', pct: 64, tier: 'Needs Improvement', barClass: 'bg-[#D6AD62] dark:bg-[#D6AD62]' },
  { label: 'SQL & Databases', pct: 58, tier: 'Needs Improvement', barClass: 'bg-[#D6AD62] dark:bg-[#D6AD62]' },
  { label: 'Test Automation', pct: 45, tier: 'Needs Improvement', barClass: 'bg-[#174B3A] dark:bg-[#1F634C]' },
]

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div className="min-h-screen bg-surface-main text-content-primary">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface-secondary/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Logo size="md" />

          <nav
            aria-label="Landing Navigation"
            className="hidden items-center gap-7 text-[13px] font-medium text-content-secondary md:flex"
          >
            <a href="#how-it-works" className="whitespace-nowrap transition hover:text-accent-text">
              How It Works
            </a>
            <a href="#features" className="whitespace-nowrap transition hover:text-accent-text">
              Features
            </a>
            <a href="#skill-gap-note" className="whitespace-nowrap transition hover:text-accent-text">
              Methodology
            </a>
            <a href="#about" className="whitespace-nowrap transition hover:text-accent-text">
              About
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <ThemeToggle />
            <Link to="/login" className="hidden sm:inline-flex">
              <Button variant="secondary" size="sm">Login</Button>
            </Link>
            <Link to="/register" className="hidden sm:inline-flex">
              <Button size="sm">Get Started</Button>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-surface-card text-content-primary md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-border-subtle bg-surface-secondary px-4 pb-5 pt-3 md:hidden">
            <nav className="flex flex-col gap-1 text-sm font-medium text-content-secondary">
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-surface-muted hover:text-content-primary"
              >
                How It Works
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-surface-muted hover:text-content-primary"
              >
                Features
              </a>
              <a
                href="#skill-gap-note"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-surface-muted hover:text-content-primary"
              >
                Methodology
              </a>
              <a
                href="#about"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-surface-muted hover:text-content-primary"
              >
                About
              </a>
            </nav>
            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-border-subtle pt-4">
              <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="secondary" fullWidth size="sm">Login</Button>
              </Link>
              <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                <Button fullWidth size="sm">Get Started</Button>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="border-b border-border-subtle">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-text">
                Career Readiness & Skill Gap Platform
              </p>
              <h1 className="font-editorial text-4xl font-semibold leading-[1.12] tracking-tight text-content-primary sm:text-5xl lg:text-[52px]">
                Measure what industry expects, then close the gap with clarity.
              </h1>
              <p className="max-w-lg text-[15px] leading-relaxed text-content-secondary sm:text-base">
                Assess your demonstrated abilities against weighted QA Engineer job requirements,
                review transparent competency evidence, and follow a personalized roadmap built around
                your real priorities.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to="/register">
                  <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Get Started
                  </Button>
                </Link>
                <a href="#how-it-works">
                  <Button variant="secondary" size="lg">
                    How It Works
                  </Button>
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border-subtle pt-5 text-xs font-medium text-content-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-sage-ink" /> QA Engineer framework
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-sage-ink" /> Separate match & readiness scores
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-sage-ink" /> Honest unassessed status
                </span>
              </div>
            </div>

            {/* Clean interface preview card */}
            <div className="lg:col-span-6">
              <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card sm:p-7">
                <div className="flex items-center justify-between border-b border-border-subtle pb-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-content-muted">
                      Illustrative Workspace Preview
                    </p>
                    <h2 className="mt-1 text-base font-bold text-content-primary">
                      QA Engineer Skill Overview
                    </h2>
                  </div>
                  <span className="rounded-md border border-border-subtle bg-sage-wash px-2.5 py-1 text-[11px] font-semibold text-sage-ink">
                    Active Pathway
                  </span>
                </div>

                {/* Two distinct metrics side by side */}
                <div className="mt-5 grid grid-cols-2 gap-3.5">
                  <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-content-muted">
                      Industry Skill Match
                    </p>
                    <p className="mt-2 text-2xl font-bold tracking-tight text-accent-text tabular-nums">
                      68%
                    </p>
                    <p className="mt-1 text-[11px] text-content-secondary">
                      Weighted evidence match
                    </p>
                  </div>
                  <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-content-muted">
                      Career Readiness
                    </p>
                    <p className="mt-2 text-2xl font-bold tracking-tight text-sage-ink tabular-nums">
                      71%
                    </p>
                    <p className="mt-1 text-[11px] text-content-secondary">
                      Assessed target attainment
                    </p>
                  </div>
                </div>

                {/* Clean skill bars */}
                <div className="mt-6 space-y-3.5">
                  {SNAPSHOT_PREVIEW.map((row) => (
                    <div key={row.label} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-content-primary">{row.label}</span>
                        <div className="flex items-center gap-2.5">
                          <span className="text-[11px] text-content-muted">{row.tier}</span>
                          <span className="w-8 text-right font-semibold text-content-primary tabular-nums">
                            {row.pct}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-sage-wash">
                        <div
                          className={`h-full rounded-full ${row.barClass}`}
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center justify-between border-t border-border-subtle pt-3 text-xs text-content-muted">
                    <span className="font-medium text-content-secondary">Performance Testing</span>
                    <span className="rounded-md border border-dashed border-border-strong px-2 py-0.5 text-[11px] font-medium">
                      Not Yet Assessed
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How CareerMate Works — Numbered Editorial Strip */}
      <section id="how-it-works" className="border-b border-border-subtle bg-surface-secondary">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sage-ink">
              Process
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-semibold tracking-tight text-content-primary sm:text-4xl">
              How CareerMate works
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-content-secondary sm:text-[15px]">
              A disciplined three-stage workflow connecting demonstrated assessment evidence with
              industry-weighted preparation priorities.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 divide-y divide-border-subtle border-y border-border-subtle md:grid-cols-3 md:divide-x md:divide-y-0">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="py-7 md:px-7 md:first:pl-0 md:last:pr-0"
              >
                <span className="font-editorial text-2xl font-semibold text-accent-text tabular-nums">
                  {item.step}
                </span>
                <h3 className="mt-3 text-lg font-bold text-content-primary">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-content-secondary">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sage-ink">
              Capabilities
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-semibold tracking-tight text-content-primary sm:text-4xl">
              Built for rigorous career readiness
            </h2>
          </div>
          <p className="max-w-sm text-sm text-content-secondary">
            Every metric stays transparent, grounded in real assessment answers and approved role weights.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => (
            <div
              key={feat.title}
              className="rounded-xl border border-border-subtle bg-surface-card p-6 transition hover:border-border-strong"
            >
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-sage-wash/70">
                {feat.icon}
              </div>
              <h3 className="mt-4 text-[15px] font-bold text-content-primary">{feat.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-content-secondary">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Methodology / Final CTA Band — Solid Deep Burgundy */}
      <section id="skill-gap-note" className="mx-auto max-w-6xl px-4 pb-16 pt-2 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-[#174B3A] dark:bg-[#174B3A] p-7 text-[#FFFFFF] sm:p-11">
          <div className="flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#EBD6A5]">
                Scoring Integrity
              </p>
              <h2 className="font-editorial mt-2 text-2xl font-semibold leading-snug sm:text-3xl">
                Unassessed skills are never treated as zero or missing.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#FFFFFF]/85">
                Start with a baseline assessment, inspect your separate Industry Skill Match and
                Career Readiness scores, and build a focused preparation plan you can revisit over time.
              </p>
            </div>
            <Link to="/register" className="shrink-0">
              <Button
                variant="secondary"
                size="lg"
                className="border-[#FFFFFF] bg-[#F9F7F1] text-[#174B3A] hover:bg-[#F4F1E8]"
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Create Account
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Deep Charcoal-Sage Footer */}
      <footer id="about" className="bg-[#20352C] text-[#FFFFFF]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="space-y-3 md:col-span-2">
              <div className="flex items-center gap-2.5">
                <span className="font-editorial inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#174B3A] text-base font-semibold text-[#FFFFFF]">
                  C
                </span>
                <span className="font-editorial text-lg font-semibold tracking-tight">CareerMate</span>
              </div>
              <p className="max-w-sm text-xs leading-relaxed text-[#EBD6A5]/85">
                Structured career-readiness assessment, weighted skill-gap analysis, and
                personalized learning pathways for university students.
              </p>
            </div>
            <div className="space-y-2.5 text-xs">
              <p className="font-semibold uppercase tracking-wider text-[#EBD6A5]/70">Platform</p>
              <div className="flex flex-col gap-2 text-[#FFFFFF]/90">
                <Link to="/login" className="hover:underline">Student Login</Link>
                <Link to="/register" className="hover:underline">Student Registration</Link>
                <Link to="/design-system" className="hover:underline">UI Design System</Link>
              </div>
            </div>
            <div className="space-y-2.5 text-xs">
              <p className="font-semibold uppercase tracking-wider text-[#EBD6A5]/70">Administration</p>
              <div className="flex flex-col gap-2 text-[#FFFFFF]/90">
                <Link to="/admin/login" className="inline-flex items-center gap-1.5 hover:underline">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#83A98C]" /> Admin Console Login
                </Link>
                <span className="text-[#EBD6A5]/70">ICT Expo 5.0 · TICT3153</span>
              </div>
            </div>
          </div>
          <hr className="my-7 border-white/12" />
          <p className="text-[11px] leading-relaxed text-[#EBD6A5]/70">
            CareerMate is a career-readiness and skill-gap analysis platform for university students.
            It is not a job portal, job application system, employment guarantee service, or complete course-hosting LMS.
          </p>
        </div>
      </footer>
    </div>
  )
}

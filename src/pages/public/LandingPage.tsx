import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Search,
  ShieldCheck,
  Target,
} from 'lucide-react'
import { Button, Logo, ThemeToggle } from '../../components/ui'

const HOW_IT_WORKS = [
  {
    step: '1',
    title: 'Assess Your Skills',
    desc: 'Take a competency-mapped QA Engineer assessment covering seven skill categories.',
    bg: 'bg-[#E9DFFF] dark:bg-[#2F2957]',
    icon: <ClipboardCheck className="h-5 w-5 text-[#6542C8] dark:text-[#C5B3FF]" />,
  },
  {
    step: '2',
    title: 'Discover Your Skill Gaps',
    desc: 'Compare your demonstrated results with weighted industry requirements.',
    bg: 'bg-[#B9C8FF]/45 dark:bg-[#27335C]',
    icon: <Search className="h-5 w-5 text-[#242344] dark:text-[#B9C8FF]" />,
  },
  {
    step: '3',
    title: 'Follow Your Learning Roadmap',
    desc: 'Get a personalised, prioritised path with recommended external resources.',
    bg: 'bg-[#D9F4E8] dark:bg-[#183A31]',
    icon: <Target className="h-5 w-5 text-[#175A3E] dark:text-emerald-200" />,
  },
]

const FEATURES = [
  {
    title: 'Role-based Skill Assessment',
    desc: 'Objective and scenario-based QA questions mapped to skills and competency levels.',
    icon: <ClipboardCheck className="h-5 w-5 text-[#6542C8] dark:text-[#C5B3FF]" />,
  },
  {
    title: 'Industry Skill Analysis',
    desc: 'Skill weights derived from collected QA job descriptions: frequency, recency and emphasis.',
    icon: <Cpu className="h-5 w-5 text-[#6542C8] dark:text-[#C5B3FF]" />,
  },
  {
    title: 'Skill Gap Analysis',
    desc: 'See strengths, weaknesses and missing skills against what industry expects.',
    icon: <Search className="h-5 w-5 text-[#6542C8] dark:text-[#C5B3FF]" />,
  },
  {
    title: 'Two Separate Scores',
    desc: 'Industry Skill Match and Career Readiness Score are measured and shown separately.',
    icon: <BarChart3 className="h-5 w-5 text-[#6542C8] dark:text-[#C5B3FF]" />,
  },
  {
    title: 'Personalised Roadmap',
    desc: 'A gamified learning path prioritised by your biggest weighted gaps.',
    icon: <BookOpen className="h-5 w-5 text-[#6542C8] dark:text-[#C5B3FF]" />,
  },
  {
    title: 'Progress & Rewards',
    desc: 'XP, streaks and badges that keep you motivated while you improve.',
    icon: <Award className="h-5 w-5 text-[#6542C8] dark:text-[#C5B3FF]" />,
  },
]

const SNAPSHOT_PREVIEW = [
  { label: 'Manual Testing', pct: 82 },
  { label: 'API Testing', pct: 64 },
  { label: 'Automation', pct: 45 },
  { label: 'SQL & Databases', pct: 58 },
]

export function LandingPage() {
  return (
    <div className="min-h-screen bg-surface-main text-content-primary">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface-sidebar/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Logo size="md" />

          <nav aria-label="Landing Navigation" className="hidden items-center gap-6 text-xs font-semibold text-content-secondary md:flex">
            <a href="#how-it-works" className="hover:text-[#6542C8] dark:hover:text-[#B49BFF]">How It Works</a>
            <a href="#features" className="hover:text-[#6542C8] dark:hover:text-[#B49BFF]">Features</a>
            <a href="#skill-gap-note" className="hover:text-[#6542C8] dark:hover:text-[#B49BFF]">Skill Gap Analysis</a>
            <a href="#about" className="hover:text-[#6542C8] dark:hover:text-[#B49BFF]">About</a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link to="/login">
              <Button variant="secondary" size="sm">Login</Button>
            </Link>
            <Link to="/register">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#FFF0C2] px-3.5 py-1 text-xs font-bold text-[#242344]">
              Internship Era: ON 🔥
            </span>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-content-primary sm:text-5xl">
              Your Internship Era Starts Here!
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-content-secondary sm:text-base">
              Discover your current skills, compare them against weighted IT industry expectations,
              and follow a personalised learning roadmap for your QA Engineer journey.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/register">
                <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Get Started
                </Button>
              </Link>
              <a href="#how-it-works">
                <Button variant="secondary" size="lg">
                  Explore CareerMate
                </Button>
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-semibold text-content-muted">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#6542C8] dark:text-[#B49BFF]" /> QA Engineer role
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#6542C8] dark:text-[#B49BFF]" /> Industry Skill Match
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#6542C8] dark:text-[#B49BFF]" /> Career Readiness
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative rounded-[24px] border border-border-subtle bg-gradient-to-br from-[#E9DFFF] via-surface to-[#B9C8FF]/45 p-6 shadow-card dark:from-[#2F2957] dark:via-surface-elevated dark:to-[#27335C]">
              <div className="mb-4 flex items-center justify-between">
                <span className="rounded-full bg-[#FFF0C2] px-3 py-1 text-[11px] font-bold text-[#242344]">
                  Illustrative Preview
                </span>
                <span className="rounded-full bg-[#D9F4E8] px-3 py-1 text-[11px] font-bold text-[#175A3E]">
                  ⚡ +150 XP
                </span>
              </div>
              <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-sm">
                <p className="text-sm font-bold text-content-primary">QA Skill Snapshot</p>
                <div className="mt-4 space-y-3">
                  {SNAPSHOT_PREVIEW.map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-content-secondary">{row.label}</span>
                        <span className="text-[#6542C8] dark:text-[#B49BFF]">{row.pct}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#E9DFFF] dark:bg-[#2F2957]">
                        <div
                          className="h-full rounded-full bg-[#6542C8] dark:bg-[#9B7AEA]"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-content-secondary">
                <span>🔥 Daily Streak</span>
                <span>🏅 Milestone Badges</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How CareerMate Works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold text-content-primary sm:text-3xl">How CareerMate Works</h2>
          <p className="mt-2 text-sm text-content-secondary">
            Three simple steps from where you are today to where industry expects you to be.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className={`rounded-[20px] border border-border-subtle p-6 shadow-card ${item.bg}`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#6542C8] text-xs font-extrabold text-white">
                  {item.step}
                </span>
                {item.icon}
              </div>
              <h3 className="mt-4 text-lg font-bold text-content-primary">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-content-secondary">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Feature Grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold text-content-primary sm:text-3xl">
            Built for your career readiness journey
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => (
            <div
              key={feat.title}
              className="rounded-[18px] border border-border-subtle bg-surface p-6 shadow-card transition hover:-translate-y-0.5"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9DFFF] dark:bg-[#2F2957]">
                {feat.icon}
              </div>
              <h3 className="mt-4 text-base font-bold text-content-primary">{feat.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-content-secondary">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Transparency Banner + CTA */}
      <section id="skill-gap-note" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="rounded-[24px] bg-gradient-to-r from-[#6542C8] to-[#9B7AEA] p-6 text-white shadow-card sm:p-10">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-extrabold sm:text-3xl">
                One more step towards your Internship Era!
              </h2>
              <p className="mt-2 text-sm text-[#E9DFFF]">
                Your Future. Your Journey. Your Era. Clear assessment evidence with transparent weighting.
              </p>
            </div>
            <Link to="/register">
              <Button variant="secondary" size="lg" className="border-white bg-white text-[#6542C8] hover:bg-[#F8F6FF]">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Dark Indigo Footer (Figma Page 03) */}
      <footer id="about" className="mt-12 bg-[#242344] text-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="space-y-2 md:col-span-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white text-sm font-extrabold text-[#6542C8]">
                  C
                </span>
                <span className="text-base font-extrabold">CareerMate</span>
              </div>
              <p className="text-xs text-[#D4D0EC]">
                Internship Era: ON ✨ · Your Future. Your Journey. Your Era.
              </p>
            </div>
            <div className="space-y-2 text-xs">
              <p className="font-bold text-white">Platform</p>
              <div className="flex flex-col gap-1.5 text-[#D4D0EC]">
                <Link to="/login" className="hover:text-white">Student Login</Link>
                <Link to="/register" className="hover:text-white">Student Registration</Link>
                <Link to="/design-system" className="hover:text-white">UI Design System</Link>
              </div>
            </div>
            <div className="space-y-2 text-xs">
              <p className="font-bold text-white">Administration & Info</p>
              <div className="flex flex-col gap-1.5 text-[#D4D0EC]">
                <Link to="/admin/login" className="inline-flex items-center gap-1 hover:text-white">
                  <ShieldCheck className="h-3.5 w-3.5" /> Admin Console Login
                </Link>
                <span>ICT Expo 5.0 · TICT3153</span>
              </div>
            </div>
          </div>
          <hr className="my-6 border-white/15" />
          <p className="text-[11px] leading-relaxed text-[#A19CC4]">
            CareerMate is a career-readiness and skill-gap analysis platform for university students.
            It is not a job portal, job application system, employment guarantee service, or complete course-hosting LMS.
          </p>
        </div>
      </footer>
    </div>
  )
}

import { useState } from 'react'
import {
  Award,
  BookOpen,
  CheckCircle2,
  Database,
  Layers,
  LayoutDashboard,
  Palette,
  Sparkles,
  Target,
} from 'lucide-react'
import { FoundationShell } from '../components/layout/FoundationShell'
import {
  Button,
  DonutProgress,
  Input,
  Logo,
  MetricCard,
  Modal,
  ProgressBar,
  SidebarNavItem,
  StatusBadge,
} from '../components/ui'

const PURPLE_BLOOM_SWATCHES = [
  { name: 'primary-purple', hex: '#6542C8', textLight: true },
  { name: 'secondary-purple', hex: '#9B7AEA', textLight: true },
  { name: 'light-lavender', hex: '#E9DFFF', textLight: false },
  { name: 'soft-blue', hex: '#B9C8FF', textLight: false },
  { name: 'warm-yellow', hex: '#FFF0C2', textLight: false },
  { name: 'main', hex: '#F8F6FF', textLight: false },
  { name: 'mint-green', hex: '#D9F4E8', textLight: false },
  { name: 'white', hex: '#FFFFFF', textLight: false },
  { name: 'dark', hex: '#242344', textLight: true },
]

export function DesignShowcasePage() {
  const [activeNav, setActiveNav] = useState('dashboard')
  const [emailInput, setEmailInput] = useState('nimali@university.ac.lk')
  const [errorEmailInput, setErrorEmailInput] = useState('name@gmail')
  const [modalOpen, setModalOpen] = useState(false)

  const emailError =
    errorEmailInput.trim().length === 0 || !errorEmailInput.endsWith('.ac.lk')
      ? 'Please use your university email'
      : undefined

  return (
    <FoundationShell activeNav={activeNav} onSelectNav={setActiveNav}>
      <div className="space-y-8">
        {/* Phase 1 Status Header */}
        <section className="rounded-[20px] bg-gradient-to-r from-[#6542C8] via-[#7551D6] to-[#9B7AEA] p-4 text-white shadow-card sm:p-6 md:p-8">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="min-w-0 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0C2] px-3 py-1 text-xs font-bold text-[#242344]">
                  Internship Era: ON
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white">
                  Phase 1 Foundation Ready
                </span>
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Purple Bloom UI Kit &amp; Responsive Shell
              </h1>
              <p className="max-w-2xl text-sm text-purple-100 sm:text-base">
                Component primitives, typography scale, Light/Dark themes, and responsive
                breakpoints matching your 12 Figma pages. All figures below are illustrative
                sample previews prior to Phase 2 PostgreSQL integration.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                className="border-white/30 bg-white text-[#6542C8] hover:bg-[#F8F6FF]"
                onClick={() => setModalOpen(true)}
                leftIcon={<Sparkles className="h-4 w-4" />}
              >
                Test Sample Modal
              </Button>
            </div>
          </div>
        </section>

        {/* Phase Gate Info Card */}
        <section className="rounded-[16px] border border-border-subtle bg-surface p-4 shadow-card sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF0C2] text-[#7A5900] dark:bg-amber-400/20 dark:text-amber-200">
                <Database className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold text-content-primary">
                  Next Prerequisite Before Phase 2: Local PostgreSQL Installation
                </h2>
                <p className="mt-0.5 break-words text-xs text-content-muted">
                  Frontend foundation &amp; Python backend environment (`venv312`) are verified.
                  Follow the PostgreSQL setup steps in our summary or <code className="break-all">careermate/README.md</code> before approving Phase 2.
                </p>
              </div>
            </div>
            <StatusBadge
              status="pending_review"
              label="Phase 2 Awaiting PostgreSQL"
              className="self-start shrink-0 sm:self-center"
            />
          </div>
        </section>

        {/* KPI Metric Cards (Figma Page 02 & 04) */}
        <section aria-labelledby="kpi-heading" className="space-y-3">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="kpi-heading" className="text-lg font-bold text-content-primary">
              KPI Metric Cards (Sample Preview)
            </h2>
            <span className="text-xs text-content-muted">Separate readiness &amp; skill match metrics</span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Industry Skill Match"
              value="68%"
              subtitle="Weighted against approved industry skills"
              icon={<Target className="h-4 w-4" />}
              accent="lavender"
            />
            <MetricCard
              title="Career Readiness Score"
              value="72 / 100"
              subtitle="Separate metric from documented evidence"
              icon={<Award className="h-4 w-4" />}
              accent="yellow"
            />
            <MetricCard
              title="Learning Progress"
              value="42%"
              subtitle="5 of 12 roadmap activities completed"
              icon={<BookOpen className="h-4 w-4" />}
              accent="blue"
            />
            <MetricCard
              title="Completed Assessments"
              value="3"
              subtitle="Latest: 5 Dec 2026 (Sample)"
              icon={<CheckCircle2 className="h-4 w-4" />}
              accent="mint"
            />
          </div>
        </section>

        {/* Palette & Typography Grid (Figma Page 01 & Page 02) */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-[16px] border border-border-subtle bg-surface p-4 shadow-card sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Palette className="h-4 w-4 text-[#6542C8] dark:text-[#B49BFF]" />
              <h2 className="text-base font-bold text-content-primary">
                Purple Bloom Color System
              </h2>
            </div>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 sm:gap-3">
              {PURPLE_BLOOM_SWATCHES.map((swatch) => (
                <div key={swatch.name} className="min-w-0 space-y-1.5">
                  <div
                    className="flex h-14 items-end rounded-xl border border-border-subtle p-1.5 shadow-sm sm:p-2"
                    style={{ backgroundColor: swatch.hex }}
                  >
                    <span
                      className={`text-[10px] font-bold ${
                        swatch.textLight ? 'text-white' : 'text-[#242344]'
                      }`}
                    >
                      {swatch.hex}
                    </span>
                  </div>
                  <p className="truncate text-[11px] font-medium text-content-secondary">
                    {swatch.name}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[16px] border border-border-subtle bg-surface p-4 shadow-card sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#6542C8] dark:text-[#B49BFF]" />
              <h2 className="text-base font-bold text-content-primary">
                Plus Jakarta Sans Typography Scale
              </h2>
            </div>
            <div className="space-y-2.5">
              <p className="text-2xl font-extrabold tracking-tight text-content-primary sm:text-3xl">
                Display / H1 — Your Internship Era Starts Here!
              </p>
              <p className="text-xl font-bold text-content-primary">
                Heading H2 — Skill Gap Analysis
              </p>
              <p className="text-base font-bold text-content-primary">
                Heading H3 — Learning Roadmap
              </p>
              <p className="text-sm text-content-secondary">
                Body Large — Discover your skills and industry expectations.
              </p>
              <p className="text-xs text-content-muted">
                Caption — Illustrative sample data prior to database integration.
              </p>
            </div>
          </div>
        </section>

        {/* Buttons, Inputs & Status Badges (Figma Page 02) */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-5 rounded-[16px] border border-border-subtle bg-surface p-4 shadow-card sm:p-6">
            <h2 className="text-base font-bold text-content-primary">
              Buttons, Navigation Items &amp; Progress
            </h2>

            <div className="flex flex-wrap gap-3">
              <Button variant="primary">Get Started</Button>
              <Button variant="secondary">Get Started</Button>
              <Button variant="lavender">Soft Action</Button>
              <Button variant="primary" disabled>
                Disabled
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <SidebarNavItem
                label="Dashboard (Inactive)"
                icon={<LayoutDashboard className="h-4 w-4" />}
              />
              <SidebarNavItem
                label="Dashboard (Active)"
                icon={<LayoutDashboard className="h-4 w-4" />}
                active
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 pt-2 sm:justify-start">
              <div className="w-full min-w-0 space-y-2.5 sm:min-w-[180px] sm:flex-1">
                <ProgressBar value={82} tone="purple" ariaLabel="Manual testing progress" />
                <ProgressBar value={58} tone="secondary" ariaLabel="API testing progress" />
                <ProgressBar value={45} tone="mint" ariaLabel="Automation progress" />
              </div>
              <div className="shrink-0">
                <DonutProgress value={55} label="55%" size={104} strokeWidth={12} />
              </div>
            </div>
          </div>

          <div className="space-y-5 rounded-[16px] border border-border-subtle bg-surface p-4 shadow-card sm:p-6">
            <h2 className="text-base font-bold text-content-primary">
              Form Validation &amp; Competency Status Badges
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="University Email"
                placeholder="name@university.ac.lk"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
              />
              <Input
                label="University Email (Validation Test)"
                placeholder="name@university.ac.lk"
                value={errorEmailInput}
                onChange={(e) => setErrorEmailInput(e.target.value)}
                error={emailError}
              />
            </div>

            <div>
              <p className="mb-2.5 text-xs font-semibold text-content-secondary">
                Competency &amp; Skill Classification Pills
              </p>
              <div className="flex flex-wrap gap-2">
                <StatusBadge status="strong" />
                <StatusBadge status="good" />
                <StatusBadge status="needs_improvement" />
                <StatusBadge status="missing_skill" />
                <StatusBadge status="not_yet_assessed" />
              </div>
            </div>

            <div>
              <p className="mb-2.5 text-xs font-semibold text-content-secondary">
                Brand Variants (Light / Admin Console)
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Logo variant="light" showHeart />
                <div className="rounded-xl bg-[#242344] px-3.5 py-2">
                  <Logo variant="dark" badge="Admin Console" size="sm" />
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Modal Preview matching Figma Page 05 & 10 style */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Exit assessment? 🤔"
        subtitle="Example accessible modal component (matching Figma Page 05)."
        footer={
          <>
            <Button variant="primary" onClick={() => setModalOpen(false)}>
              Keep Going
            </Button>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Close Preview
            </Button>
          </>
        }
      >
        <p className="text-sm text-content-secondary">
          Pressing <kbd className="rounded border border-border-subtle px-1.5 py-0.5 text-xs">Esc</kbd> or clicking the backdrop closes this modal cleanly. Both light and dark modes adapt automatically.
        </p>
      </Modal>
    </FoundationShell>
  )
}

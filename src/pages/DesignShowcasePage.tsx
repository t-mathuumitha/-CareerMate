import { useState } from 'react'
import {
  Award,
  BookOpen,
  CheckCircle2,
  Layers,
  LayoutDashboard,
  Palette,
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

const EMERALD_GROWTH_SWATCHES = [
  { name: 'Alabaster (60%)', hex: '#F4F1E8', textLight: false },
  { name: 'Pure White', hex: '#FFFFFF', textLight: false },
  { name: 'Border Hairline', hex: '#E0DCD0', textLight: false },
  { name: 'Soft Emerald Wash', hex: '#E3EDE6', textLight: false },
  { name: 'Soft Emerald', hex: '#83A98C', textLight: false },
  { name: 'Deep Emerald (30%)', hex: '#174B3A', textLight: true },
  { name: 'Dark Forest', hex: '#20352C', textLight: true },
  { name: 'Pale Gold', hex: '#EBD6A5', textLight: false },
  { name: 'Warm Gold (10%)', hex: '#D6AD62', textLight: false },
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
        {/* Header */}
        <section className="rounded-2xl bg-[#174B3A] p-6 text-[#FFFFFF] sm:p-8">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="min-w-0 space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#EBD6A5]">
                Official Design System · 60 / 30 / 10
              </p>
              <h1 className="font-editorial text-2xl font-semibold tracking-tight sm:text-4xl">
                Emerald Growth UI System
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-[#E3EDE6]">
                Alabaster surfaces, Deep &amp; Soft Emerald structure, and Warm Gold accents
                paired with Fraunces editorial headings and Plus Jakarta Sans interface typography.
              </p>
            </div>
            <Button
              variant="secondary"
              className="shrink-0 border-[#FFFFFF] bg-[#FFFFFF] text-[#174B3A] hover:bg-[#F4F1E8]"
              onClick={() => setModalOpen(true)}
            >
              Preview Modal
            </Button>
          </div>
        </section>

        {/* KPI Metric Cards */}
        <section aria-labelledby="kpi-heading" className="space-y-3">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="kpi-heading" className="text-lg font-bold text-content-primary">
              KPI Metric Cards (Illustrative Preview)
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
              subtitle="Illustrative sample preview"
              icon={<CheckCircle2 className="h-4 w-4" />}
              accent="mint"
            />
          </div>
        </section>

        {/* Palette & Typography Grid */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Palette className="h-4 w-4 text-accent-text" />
              <h2 className="text-base font-bold text-content-primary">
                Emerald Growth Color System
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {EMERALD_GROWTH_SWATCHES.map((swatch) => (
                <div key={swatch.name} className="min-w-0 space-y-1.5">
                  <div
                    className="flex h-14 items-end rounded-lg border border-border-subtle p-1.5"
                    style={{ backgroundColor: swatch.hex }}
                  >
                    <span
                      className={`text-[10px] font-semibold tabular-nums ${
                        swatch.textLight ? 'text-[#FFFFFF]' : 'text-[#20352C]'
                      }`}
                    >
                      {swatch.hex}
                    </span>
                  </div>
                  <p className="text-[11px] font-medium leading-tight text-content-secondary">
                    {swatch.name}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Layers className="h-4 w-4 text-sage-ink" />
              <h2 className="text-base font-bold text-content-primary">
                Editorial &amp; Interface Typography
              </h2>
            </div>
            <div className="space-y-3">
              <p className="font-editorial text-2xl font-semibold tracking-tight text-content-primary sm:text-3xl">
                Fraunces Display — Career Readiness
              </p>
              <p className="text-xl font-bold text-content-primary">
                Plus Jakarta Sans H2 — Skill Gap Analysis
              </p>
              <p className="text-base font-bold text-content-primary">
                Heading H3 — Learning Roadmap
              </p>
              <p className="text-sm text-content-secondary">
                Body — Clear assessment evidence paired with transparent industry weighting.
              </p>
              <p className="tabular-nums text-xs text-content-muted">
                Tabular Data — 82.4% · 68 / 100 · Weight 0.25 · 4 / 12 completed
              </p>
            </div>
          </div>
        </section>

        {/* Buttons, Inputs & Status Badges */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-5 rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card sm:p-6">
            <h2 className="text-base font-bold text-content-primary">
              Buttons, Navigation Items &amp; Progress
            </h2>

            <div className="flex flex-wrap gap-3">
              <Button variant="primary">Get Started</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="lavender">Soft Emerald</Button>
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
                <ProgressBar value={58} tone="blue" ariaLabel="API testing progress" />
                <ProgressBar value={null} ariaLabel="Unassessed skill" />
              </div>
              <div className="flex shrink-0 gap-4">
                <DonutProgress value={68} size={96} strokeWidth={9} tone="burgundy" />
                <DonutProgress value={null} size={96} strokeWidth={9} tone="sage" />
              </div>
            </div>
          </div>

          <div className="space-y-5 rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card sm:p-6">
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
                label="University Email (Validation)"
                placeholder="name@university.ac.lk"
                value={errorEmailInput}
                onChange={(e) => setErrorEmailInput(e.target.value)}
                error={emailError}
              />
            </div>

            <div>
              <p className="mb-2.5 text-xs font-semibold text-content-secondary">
                All Five Official Competency Classifications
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
                <Logo variant="light" />
                <div className="rounded-lg bg-[#20352C] px-3.5 py-2">
                  <Logo variant="dark" badge="Admin Console" size="sm" />
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Exit assessment?"
        subtitle="Accessible confirmation dialog styled with Emerald Growth tokens."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Close Preview
            </Button>
            <Button variant="primary" onClick={() => setModalOpen(false)}>
              Keep Going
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

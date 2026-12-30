import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight, CheckCircle2, ClipboardCheck, Layers, ListChecks } from 'lucide-react'
import { StudentShell } from '../../components/layout/StudentShell'
import { Button } from '../../components/ui'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../services/apiClient'
import type { AssessmentOverviewDTO, AttemptSessionDTO } from '../../types/api'

const INSTRUCTIONS = [
  'You can move back and forward or skip questions before submitting (answer at least one to submit).',
  'Choose one answer for objective questions and read each scenario carefully.',
  'Work on your own — results reflect your demonstrated knowledge today.',
  "Unanswered questions and skills without evidence stay 'Not Yet Assessed' and are excluded from scoring denominators (never zero).",
  'Submit when you are ready. Results appear straight after submission.',
]

export function AssessmentIntroPage() {
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [overview, setOverview] = useState<AssessmentOverviewDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)

  useEffect(() => {
    apiFetch<AssessmentOverviewDTO>('/assessments/overview')
      .then(setOverview)
      .catch((err) => showToast(err instanceof Error ? err.message : 'Unable to load assessment overview.', 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  const handleStart = async (categoryId?: number) => {
    if (!overview) return
    if (!categoryId && overview.in_progress_attempt_id) {
      navigate(`/assessment/attempt/${overview.in_progress_attempt_id}`)
      return
    }
    setStarting(true)
    try {
      const attempt = await apiFetch<AttemptSessionDTO>('/assessments/attempts', {
        method: 'POST',
        body: JSON.stringify({
          career_role_id: overview.career_role_id,
          category_id: categoryId ?? null,
        }),
      })
      navigate(`/assessment/attempt/${attempt.id}`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to start assessment.', 'error')
    } finally {
      setStarting(false)
    }
  }

  return (
    <StudentShell>
      {loading || !overview ? (
        <div className="h-72 animate-pulse rounded-xl bg-surface-muted" />
      ) : (
        <div className="space-y-6">
          {/* Editorial Burgundy Assessment Header */}
          <section className="rounded-2xl bg-[#174B3A] dark:bg-[#174B3A] p-6 text-[#FFFFFF] sm:p-8">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#EBD6A5]">
              <ClipboardCheck className="h-3.5 w-3.5" /> Skill Assessment
            </span>
            <h1 className="font-editorial mt-2 text-2xl font-semibold sm:text-3xl">
              {overview.career_role_title} Assessment
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#FFFFFF]/85">
              Demonstrate what you know across QA competency areas. Your results are compared with
              approved industry skill requirements to reveal your strengths and gaps.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-white/10 px-3 py-1.5 tabular-nums">
                <ListChecks className="h-3.5 w-3.5 text-[#EBD6A5]" /> {overview.total_questions} questions
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-white/10 px-3 py-1.5 tabular-nums">
                <ClipboardCheck className="h-3.5 w-3.5 text-[#EBD6A5]" /> {overview.objective_count} Objective + {overview.scenario_count} scenario-based
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-white/10 px-3 py-1.5 tabular-nums">
                <Layers className="h-3.5 w-3.5 text-[#EBD6A5]" /> {overview.category_count} competency categories
              </span>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card lg:col-span-6">
              <h2 className="text-sm font-bold text-content-primary">Assessment Instructions</h2>
              <ol className="mt-4 space-y-3">
                {INSTRUCTIONS.map((text, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-content-secondary">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-sage-wash text-xs font-bold text-sage-ink tabular-nums">
                      {idx + 1}
                    </span>
                    <span>{text}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card lg:col-span-6">
              <h2 className="text-sm font-bold text-content-primary">Competency Categories</h2>
              <p className="mt-1 text-xs text-content-muted">
                Category practice updates only skills in that category and preserves previous assessment evidence for all other categories.
              </p>
              <div className="mt-4 space-y-2">
                {overview.categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-surface-secondary px-4 py-2.5 text-xs font-semibold"
                  >
                    <span className="inline-flex items-center gap-2 text-content-primary">
                      <CheckCircle2 className="h-4 w-4 text-sage-ink" />
                      {cat.name}
                    </span>
                    <div className="flex items-center gap-2.5">
                      <span className="tabular-nums text-content-secondary">
                        {cat.question_count} questions
                      </span>
                      {cat.question_count > 0 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={starting}
                          onClick={() => void handleStart(cat.id)}
                        >
                          Practice
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Transparent Disclaimers + Action */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card sm:flex-row sm:items-center">
            <div className="space-y-1 text-xs text-content-secondary">
              <p className="flex items-center gap-1.5 font-semibold text-content-primary">
                <AlertCircle className="h-4 w-4 shrink-0 text-accent-text" />
                {overview.competency_disclaimer}
              </p>
              <p className="text-content-muted">{overview.sample_content_notice}</p>
            </div>
            <Button
              size="lg"
              disabled={starting}
              onClick={() => void handleStart()}
              rightIcon={<ArrowRight className="h-4 w-4" />}
              className="shrink-0"
            >
              {starting
                ? 'Starting...'
                : overview.in_progress_attempt_id
                  ? 'Resume Assessment'
                  : 'Start Assessment'}
            </Button>
          </div>
        </div>
      )}
    </StudentShell>
  )
}

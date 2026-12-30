import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Clock, X } from 'lucide-react'
import { Button, Modal, ProgressBar, ThemeToggle } from '../../components/ui'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../services/apiClient'
import type { AssessmentResultDTO, AttemptSessionDTO } from '../../types/api'

export function AssessmentRunnerPage() {
  const { attemptId } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [session, setSession] = useState<AttemptSessionDTO | null>(null)
  const [selectedMap, setSelectedMap] = useState<Record<number, number>>({})
  const [currentIdx, setCurrentIdx] = useState(0)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [loading, setLoading] = useState(true)
  const [savingAnswer, setSavingAnswer] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [exitOpen, setExitOpen] = useState(false)
  const [submitModalOpen, setSubmitModalOpen] = useState(false)

  useEffect(() => {
    if (!attemptId) return
    apiFetch<AttemptSessionDTO>(`/assessments/attempts/${attemptId}`)
      .then((res) => {
        setSession(res)
        const restored: Record<number, number> = {}
        Object.values(res.answers).forEach((ans) => {
          if (ans.selected_option_id !== null) {
            restored[ans.question_id] = ans.selected_option_id
          }
        })
        setSelectedMap(restored)
        const firstUnanswered = res.questions.findIndex((q) => !restored[q.id])
        setCurrentIdx(firstUnanswered >= 0 ? firstUnanswered : 0)
      })
      .catch((err) => {
        showToast(err instanceof Error ? err.message : 'Unable to load assessment.', 'error')
        navigate('/assessment')
      })
      .finally(() => setLoading(false))
  }, [attemptId, navigate, showToast])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60)
    const rem = sec % 60
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`
  }

  if (loading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-main p-6">
        <div className="h-64 w-full max-w-2xl animate-pulse rounded-[22px] bg-surface-muted" />
      </div>
    )
  }

  const questions = session.questions
  const currentQ = questions[currentIdx]
  const answeredCount = Object.keys(selectedMap).length
  const pct = Math.round(((currentIdx + 1) / questions.length) * 100)

  const handleSelectOption = async (optionId: number) => {
    if (!currentQ || !attemptId) return
    setSelectedMap((prev) => ({ ...prev, [currentQ.id]: optionId }))
    setSavingAnswer(true)
    try {
      await apiFetch(`/assessments/attempts/${attemptId}/answers`, {
        method: 'PUT',
        body: JSON.stringify({
          question_id: currentQ.id,
          selected_option_id: optionId,
          time_spent_seconds: elapsedSeconds,
        }),
      })
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save answer.', 'error')
    } finally {
      setSavingAnswer(false)
    }
  }

  const handleSubmit = async () => {
    if (!attemptId) return
    setSubmitting(true)
    try {
      const result = await apiFetch<AssessmentResultDTO>(
        `/assessments/attempts/${attemptId}/submit`,
        { method: 'POST' }
      )
      setSubmitModalOpen(false)
      navigate(`/assessment/complete/${result.attempt_id}`, { state: { result } })
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit assessment.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleAbandon = async () => {
    if (!attemptId) return
    try {
      await apiFetch(`/assessments/attempts/${attemptId}/abandon`, { method: 'POST' })
    } catch {
      // Ignore error and exit cleanly
    }
    setExitOpen(false)
    navigate('/assessment')
  }

  return (
    <div className="min-h-screen bg-surface-main text-content-primary">
      {/* Distraction-free Focus Header (Figma Page 05 & Page 11) */}
      <header className="sticky top-0 z-20 border-b border-border-subtle bg-surface-sidebar/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<X className="h-4 w-4" />}
            onClick={() => setExitOpen(true)}
          >
            Exit
          </Button>

          <p className="truncate text-sm font-bold text-content-primary">
            {session.category_name
              ? `${session.career_role_title} · ${session.category_name}`
              : `${session.career_role_title} Assessment`}
          </p>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold text-content-secondary">
              <Clock className="h-3.5 w-3.5" /> {formatTimer(elapsedSeconds)}
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Progress Indicator */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#6542C8] dark:text-[#B49BFF]">
              Question {currentIdx + 1} of {questions.length}
            </span>
            <span className="text-content-muted">
              {answeredCount}/{questions.length} answered · {pct}% complete
            </span>
          </div>
          <ProgressBar value={pct} ariaLabel="Assessment progress" />
        </div>

        {/* Compact Question Navigator Pills */}
        <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Question Navigation">
          {questions.map((q, idx) => {
            const isCurrent = idx === currentIdx
            const isAnswered = Boolean(selectedMap[q.id])
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                aria-label={`Jump to question ${idx + 1}`}
                className={`h-8 min-w-[32px] rounded-lg px-2 text-xs font-bold transition ${
                  isCurrent
                    ? 'bg-[#6542C8] text-white'
                    : isAnswered
                      ? 'bg-[#E9DFFF] text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]'
                      : 'border border-border-subtle bg-surface text-content-muted hover:bg-surface-muted'
                }`}
              >
                {idx + 1}
              </button>
            )
          })}
        </div>

        {/* Question Card (Figma Page 05) */}
        {currentQ && (
          <div className="mt-5 rounded-[22px] border border-border-subtle bg-surface p-5 shadow-card sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9DFFF] px-3 py-1 text-xs font-bold text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]">
                {currentQ.category_name} · {currentQ.skill_name}
              </span>
              <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-semibold capitalize text-content-muted">
                {currentQ.competency_level}
              </span>
            </div>

            {currentQ.scenario_text && (
              <div className="mt-4 rounded-2xl bg-[#B9C8FF]/45 p-4 text-sm text-[#242344] dark:bg-[#27335C] dark:text-[#F5F3FF]">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#4E4C73] dark:text-[#B9C8FF]">
                  Scenario
                </p>
                <p className="mt-1 leading-relaxed">{currentQ.scenario_text}</p>
              </div>
            )}

            <h1 className="mt-4 text-lg font-bold leading-snug text-content-primary sm:text-xl">
              {currentQ.question_text}
            </h1>

            <div className="mt-5 space-y-3">
              {currentQ.options.map((opt) => {
                const chosen = selectedMap[currentQ.id] === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => void handleSelectOption(opt.id)}
                    className={`flex min-h-[52px] w-full items-center gap-3.5 rounded-2xl border px-4 py-3 text-left text-sm transition ${
                      chosen
                        ? 'border-[#6542C8] bg-[#E9DFFF]/75 font-semibold text-[#242344] ring-1 ring-[#6542C8] dark:border-[#9B7AEA] dark:bg-[#2F2957] dark:text-white'
                        : 'border-border-subtle bg-surface text-content-primary hover:border-border-strong hover:bg-surface-muted/50'
                    }`}
                  >
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                        chosen
                          ? 'bg-[#6542C8] text-white dark:bg-[#9B7AEA] dark:text-[#131226]'
                          : 'bg-surface-muted text-content-secondary'
                      }`}
                    >
                      {opt.option_label}
                    </span>
                    <span className="flex-1 break-words">{opt.option_text}</span>
                  </button>
                )
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button
                variant="secondary"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                leftIcon={<ArrowLeft className="h-4 w-4" />}
              >
                Previous
              </Button>

              <span className="text-xs text-content-muted">
                {savingAnswer ? 'Saving answer...' : 'Progress auto-saved'}
              </span>

              {currentIdx < questions.length - 1 ? (
                <Button
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Next
                </Button>
              ) : (
                <Button
                  disabled={answeredCount === 0}
                  onClick={() => setSubmitModalOpen(true)}
                >
                  Submit Assessment
                </Button>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Exit Assessment Confirmation Modal (Figma Page 05) */}
      <Modal
        isOpen={exitOpen}
        onClose={() => setExitOpen(false)}
        title="Exit assessment?"
        subtitle="If you exit now, this attempt will not be submitted and your answers will not be counted."
        footer={
          <>
            <Button variant="secondary" onClick={handleAbandon}>
              Exit Assessment
            </Button>
            <Button onClick={() => setExitOpen(false)}>Keep Going</Button>
          </>
        }
      >
        <p className="text-xs text-content-secondary">
          Answered questions so far: <strong>{answeredCount} of {questions.length}</strong>.
        </p>
      </Modal>

      {/* Submit Confirmation Modal */}
      <Modal
        isOpen={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        title="Submit Assessment?"
        subtitle="Your objective and scenario answers will be graded immediately and saved as a historical readiness snapshot."
        footer={
          <>
            <Button variant="secondary" onClick={() => setSubmitModalOpen(false)}>
              Review Answers
            </Button>
            <Button onClick={handleSubmit} disabled={submitting || answeredCount === 0}>
              {submitting ? 'Submitting...' : 'Confirm Submit'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-content-secondary">
          You have answered <strong>{answeredCount}</strong> of <strong>{questions.length}</strong> questions.
          {answeredCount < questions.length &&
            ' Any unanswered questions will remain Not Yet Assessed and are excluded from scoring denominators (never counted as zero).'}
        </p>
      </Modal>
    </div>
  )
}

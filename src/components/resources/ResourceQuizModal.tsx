import { useEffect, useRef, useState } from 'react'
import { Award, CheckCircle2, RefreshCw, RotateCcw, Sparkles, XCircle } from 'lucide-react'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../services/apiClient'
import type {
  LearningResourceDTO,
  ResourceQuizDTO,
  ResourceQuizSubmitResponseDTO,
} from '../../types/api'

interface ResourceQuizModalProps {
  resource: LearningResourceDTO | null
  onClose: () => void
  onCompleted: (payload: ResourceQuizSubmitResponseDTO) => void
}

export function ResourceQuizModal({
  resource,
  onClose,
  onCompleted,
}: ResourceQuizModalProps) {
  const { showToast } = useToast()
  const onCloseRef = useRef(onClose)
  const showToastRef = useRef(showToast)
  onCloseRef.current = onClose
  showToastRef.current = showToast

  const [quiz, setQuiz] = useState<ResourceQuizDTO | null>(null)
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [result, setResult] = useState<ResourceQuizSubmitResponseDTO | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const resourceId = resource?.id ?? null

  useEffect(() => {
    if (!resourceId) {
      setQuiz(null)
      setAnswers({})
      setResult(null)
      setErrorMsg(null)
      setRefreshing(false)
      setGenerating(false)
      return
    }
    let active = true
    setLoading(true)
    setAnswers({})
    setResult(null)
    setErrorMsg(null)
    apiFetch<ResourceQuizDTO>(`/resources/${resourceId}/quiz`)
      .then((data) => {
        if (active) setQuiz(data)
      })
      .catch((err) => {
        if (active) {
          showToastRef.current(
            err instanceof Error ? err.message : 'Unable to load quiz.',
            'error'
          )
          onCloseRef.current()
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [resourceId])

  if (!resource) return null

  const totalQs = quiz?.questions.length ?? 0
  const answeredCount = quiz
    ? quiz.questions.filter((q) => Boolean(answers[q.id])).length
    : 0
  const isBusy = loading || refreshing || generating || submitting

  const handleSelect = (questionId: number, optionLabel: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionLabel }))
    setErrorMsg(null)
  }

  const handleLoadFreshSet = async () => {
    setRefreshing(true)
    setErrorMsg(null)
    try {
      const nextQuiz = await apiFetch<ResourceQuizDTO>(
        `/resources/${resource.id}/quiz?fresh=1`
      )
      setQuiz(nextQuiz)
      setAnswers({})
      setResult(null)
      showToast(
        `Loaded question set #${nextQuiz.question_set_version ?? 1} with fresh questions.`,
        'info'
      )
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load new questions.')
    } finally {
      setRefreshing(false)
    }
  }

  const handleGenerateAiQuestions = async () => {
    setGenerating(true)
    setErrorMsg(null)
    try {
      const freshQuiz = await apiFetch<ResourceQuizDTO>(
        `/resources/${resource.id}/quiz/generate`,
        { method: 'POST' }
      )
      setQuiz(freshQuiz)
      setAnswers({})
      setResult(null)
      showToast('Brand-new AI quiz questions generated!', 'success')
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to generate new AI quiz questions.'
      setErrorMsg(msg)
      showToast(msg, 'error')
    } finally {
      setGenerating(false)
    }
  }

  const handleSubmit = async () => {
    if (!quiz) return
    if (answeredCount < totalQs) {
      setErrorMsg(`Please answer all ${totalQs} questions before submitting.`)
      return
    }
    setSubmitting(true)
    setErrorMsg(null)
    try {
      const payload = await apiFetch<ResourceQuizSubmitResponseDTO>(
        `/resources/${resource.id}/quiz/submit`,
        {
          method: 'POST',
          body: JSON.stringify({
            quiz_session_id: quiz.quiz_session_id,
            answers: quiz.questions.map((q) => ({
              question_id: q.id,
              selected_option_label: answers[q.id],
            })),
          }),
        }
      )
      setResult(payload)
      onCompleted(payload)
      showToast(
        payload.attempt.passed
          ? `Quiz passed with ${payload.attempt.score_pct}%! (+${payload.attempt.xp_awarded} XP)`
          : `Quiz recorded (${payload.attempt.score_pct}%). Review the explanations and retry!`,
        payload.attempt.passed ? 'success' : 'info'
      )
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit quiz.')
    } finally {
      setSubmitting(false)
    }
  }

  const masteryMeta = result
    ? result.attempt.mastery_level === 'mastered'
      ? {
          label: 'Mastered',
          className: 'bg-[#D9F4E8] text-[#175A3E] dark:bg-[#183A31] dark:text-emerald-200',
        }
      : result.attempt.passed
        ? {
            label: 'Passed',
            className: 'bg-[#B9C8FF]/55 text-[#242344] dark:bg-[#27335C] dark:text-[#E9DFFF]',
          }
        : {
            label: 'Needs Review',
            className: 'bg-[#FFF0C2] text-[#7A5600] dark:bg-[#3D3522] dark:text-amber-200',
          }
    : null

  return (
    <Modal
      isOpen={Boolean(resource)}
      onClose={onClose}
      title={result ? `Quiz Results: ${resource.title}` : `Study Quiz: ${resource.title}`}
      subtitle={`${resource.skill_name} · ${resource.provider}${quiz ? ` · Pass threshold: ${quiz.pass_threshold_pct}%` : ''}`}
      maxWidthClass="max-w-2xl"
      footer={
        result ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="secondary"
              leftIcon={<Sparkles className={`h-4 w-4 ${generating ? 'animate-pulse' : ''}`} />}
              onClick={() => void handleGenerateAiQuestions()}
              disabled={isBusy}
            >
              {generating ? 'Generating...' : 'New AI Questions'}
            </Button>
            <Button
              variant="secondary"
              leftIcon={<RotateCcw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />}
              onClick={() => void handleLoadFreshSet()}
              disabled={isBusy}
            >
              {refreshing ? 'Loading...' : 'Retake with New Set'}
            </Button>
            <Button onClick={onClose} disabled={isBusy}>
              Back to Resources
            </Button>
          </div>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button onClick={() => void handleSubmit()} disabled={isBusy || totalQs === 0}>
              {submitting ? 'Submitting...' : `Submit Quiz (${answeredCount}/${totalQs})`}
            </Button>
          </>
        )
      }
    >
      {loading || !quiz ? (
        <div className="space-y-3 py-4">
          <div className="h-20 animate-pulse rounded-2xl bg-surface-muted" />
          <div className="h-20 animate-pulse rounded-2xl bg-surface-muted" />
        </div>
      ) : result ? (
        <div className="space-y-5">
          {errorMsg && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
              {errorMsg}
            </div>
          )}

          {/* Result Summary Banner */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border-subtle bg-surface-muted p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#6542C8] text-lg font-extrabold text-white">
                {Math.round(result.attempt.score_pct)}%
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-extrabold text-content-primary">
                    {result.attempt.correct_count} / {result.attempt.total_questions} Correct
                  </span>
                  {masteryMeta && (
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${masteryMeta.className}`}>
                      {masteryMeta.label}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-content-secondary">
                  {result.attempt.passed
                    ? 'Great work! This resource has been marked Completed and synced to your Roadmap.'
                    : 'Review the explanations below, revisit the resource if needed, and try a fresh set of questions.'}
                </p>
              </div>
            </div>
            <div className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-[#FFF0C2] px-3 py-1.5 text-xs font-extrabold text-[#7A5600] dark:bg-[#3D3522] dark:text-amber-200 sm:self-center">
              <Award className="h-4 w-4" />+{result.attempt.xp_awarded} XP
            </div>
          </div>

          {/* Per-question explanation review */}
          <div className="space-y-3">
            {result.attempt.question_reviews?.map((rev, idx) => (
              <div
                key={rev.question_id}
                className={`rounded-2xl border p-4 ${
                  rev.is_correct
                    ? 'border-emerald-300 bg-[#D9F4E8]/45 dark:border-emerald-800 dark:bg-[#183A31]/45'
                    : 'border-amber-300 bg-[#FFF0C2]/45 dark:border-amber-800 dark:bg-[#3D3522]/45'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {rev.is_correct ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#175A3E] dark:text-emerald-300" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-300" />
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-bold text-content-primary">
                      Q{idx + 1}. {rev.question_text}
                    </p>
                    <p className="text-[11px] font-semibold text-content-secondary">
                      Your answer:{' '}
                      <span className="font-bold text-content-primary">
                        {rev.selected_option_label ?? '—'}
                      </span>
                      {!rev.is_correct && (
                        <>
                          {' '}
                          · Correct answer:{' '}
                          <span className="font-bold text-[#175A3E] dark:text-emerald-300">
                            {rev.correct_option_label}
                          </span>
                        </>
                      )}
                    </p>
                    <p className="text-xs leading-relaxed text-content-secondary">
                      {rev.explanation}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Dynamic Question Set Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border-subtle bg-surface-muted px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-content-secondary">
              <span className="font-bold text-content-primary">
                {quiz.source === 'ai_generated'
                  ? `Fresh AI Set #${quiz.question_set_version ?? 1}`
                  : `Question Set #${quiz.question_set_version ?? 1}`}
              </span>
              {typeof quiz.pool_size === 'number' && (
                <span>· {quiz.pool_size} questions in pool</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleLoadFreshSet()}
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-2.5 py-1.5 text-xs font-semibold text-content-primary transition hover:bg-[#E9DFFF]/50 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-[#2F2957]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? 'Updating...' : 'Next Set'}
              </button>
              <button
                type="button"
                onClick={() => void handleGenerateAiQuestions()}
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#6542C8] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#5635B3] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Sparkles className={`h-3.5 w-3.5 ${generating ? 'animate-pulse' : ''}`} />
                {generating ? 'Generating...' : 'New AI Questions'}
              </button>
            </div>
          </div>

          {/* Progress header */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-content-secondary">
              <span>Quick knowledge check after studying this resource</span>
              <span>
                {answeredCount} / {totalQs} answered
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E9DFFF] dark:bg-[#2F2957]">
              <div
                className="h-full rounded-full bg-[#6542C8] transition-all duration-200"
                style={{ width: `${totalQs > 0 ? (answeredCount / totalQs) * 100 : 0}%` }}
              />
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
              {errorMsg}
            </div>
          )}

          {/* Questions */}
          {generating || refreshing ? (
            <div className="space-y-3 py-2">
              <p className="text-xs font-semibold text-content-secondary">
                {generating
                  ? 'Generating brand-new QA questions tailored to this resource...'
                  : 'Loading a fresh set of questions...'}
              </p>
              <div className="h-24 animate-pulse rounded-2xl bg-surface-muted" />
              <div className="h-24 animate-pulse rounded-2xl bg-surface-muted" />
              <div className="h-24 animate-pulse rounded-2xl bg-surface-muted" />
            </div>
          ) : (
            <div className="space-y-4">
              {quiz.questions.map((q, qIdx) => (
                <fieldset
                  key={q.id}
                  className="rounded-2xl border border-border-subtle bg-surface p-4"
                >
                  <legend className="px-1 text-sm font-bold text-content-primary">
                    {qIdx + 1}. {q.question_text}
                  </legend>
                  <div className="mt-3 space-y-2">
                    {q.options.map((opt) => {
                      const selected = answers[q.id] === opt.option_label
                      return (
                        <label
                          key={opt.option_label}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition ${
                            selected
                              ? 'border-[#6542C8] bg-[#E9DFFF]/70 text-[#242344] dark:border-[#9B7AEA] dark:bg-[#2F2957] dark:text-[#F5F3FF]'
                              : 'border-border-subtle bg-surface-main text-content-secondary hover:bg-surface-muted'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`resource-quiz-q-${q.id}`}
                            value={opt.option_label}
                            checked={selected}
                            onChange={() => handleSelect(q.id, opt.option_label)}
                            className="h-4 w-4 accent-[#6542C8]"
                          />
                          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-surface text-[11px] font-extrabold text-[#6542C8] dark:text-[#D5C7FF]">
                            {opt.option_label}
                          </span>
                          <span className="leading-snug">{opt.option_text}</span>
                        </label>
                      )
                    })}
                  </div>
                </fieldset>
              ))}
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}


import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Map,
  MessageSquareText,
  PauseCircle,
  RefreshCw,
  Send,
  Sparkles,
} from 'lucide-react'
import { StudentShell } from '../../components/layout/StudentShell'
import { InterviewFeedbackCard } from '../../components/interview/InterviewFeedbackCard'
import { InterviewHistoryPanel } from '../../components/interview/InterviewHistoryPanel'
import { InterviewReportPanel } from '../../components/interview/InterviewReportPanel'
import { InterviewSetupPanel } from '../../components/interview/InterviewSetupPanel'
import { Button, ProgressBar } from '../../components/ui'
import { useToast } from '../../contexts/ToastContext'
import { ApiError, apiFetch } from '../../services/apiClient'
import type {
  MockInterviewDetailDTO,
  MockInterviewDifficulty,
  MockInterviewOverviewDTO,
  MockInterviewQuestionDTO,
  MockInterviewType,
} from '../../types/api'

type PageView = 'setup' | 'runner' | 'report' | 'history'

function draftStorageKey(sessionId: number, questionId: number): string {
  return `careermate-interview-draft-${sessionId}-${questionId}`
}

function readDraft(sessionId: number, questionId: number): string {
  try {
    return localStorage.getItem(draftStorageKey(sessionId, questionId)) || ''
  } catch {
    return ''
  }
}

function writeDraft(sessionId: number, questionId: number, value: string): void {
  try {
    if (value) {
      localStorage.setItem(draftStorageKey(sessionId, questionId), value)
    } else {
      localStorage.removeItem(draftStorageKey(sessionId, questionId))
    }
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `iv_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

export function MockInterviewPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [overview, setOverview] = useState<MockInterviewOverviewDTO | null>(null)
  const [activeSession, setActiveSession] = useState<MockInterviewDetailDTO | null>(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [view, setView] = useState<PageView>('setup')
  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [answerDraft, setAnswerDraft] = useState('')
  const [evalError, setEvalError] = useState<string | null>(null)
  const [startError, setStartError] = useState<string | null>(null)
  const [lastSubmittedIdemKey, setLastSubmittedIdemKey] = useState<string | null>(null)
  const [pendingFollowUp, setPendingFollowUp] = useState<MockInterviewQuestionDTO | null>(null)

  const loadOverview = useCallback(async () => {
    try {
      const data = await apiFetch<MockInterviewOverviewDTO>('/interviews/overview')
      setOverview(data)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load AI Mock Interview.', 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    void loadOverview()
  }, [loadOverview])

  const syncDraftForQuestion = useCallback(
    (session: MockInterviewDetailDTO, idx: number) => {
      const q = session.questions[idx]
      if (!q) {
        setAnswerDraft('')
        return
      }
      if (q.student_answer && q.answer_status !== 'evaluated') {
        setAnswerDraft(q.student_answer)
      } else {
        setAnswerDraft(readDraft(session.id, q.id))
      }
    },
    [],
  )

  const openSession = useCallback(
    async (sessionId: number) => {
      setEvalError(null)
      setPendingFollowUp(null)
      try {
        const session = await apiFetch<MockInterviewDetailDTO>(`/interviews/sessions/${sessionId}`)
        setActiveSession(session)
        if (session.status === 'completed' && session.report) {
          setView('report')
          return
        }
        const firstUnanswered = session.questions.findIndex(
          (q) => q.answer_status !== 'evaluated',
        )
        const targetIdx = firstUnanswered >= 0 ? firstUnanswered : Math.max(0, session.questions.length - 1)
        setCurrentIndex(targetIdx)
        syncDraftForQuestion(session, targetIdx)
        setView('runner')
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to open session.', 'error')
      }
    },
    [showToast, syncDraftForQuestion],
  )

  const handleStartInterview = async (config: {
    career_role_id: number
    interview_type: MockInterviewType
    difficulty: MockInterviewDifficulty
    question_count: 5 | 10 | 15
  }) => {
    if (starting) return
    setStartError(null)
    setEvalError(null)
    setPendingFollowUp(null)
    setStarting(true)
    const idemKey = lastSubmittedIdemKey ?? makeIdempotencyKey()
    setLastSubmittedIdemKey(idemKey)

    try {
      const created = await apiFetch<MockInterviewDetailDTO>('/interviews/sessions', {
        method: 'POST',
        body: JSON.stringify({
          ...config,
          idempotency_key: idemKey,
        }),
      })
      setLastSubmittedIdemKey(null)
      setActiveSession(created)
      setCurrentIndex(0)
      syncDraftForQuestion(created, 0)
      setView('runner')
      showToast('Personalized mock interview ready. Good luck!', 'success')
      void loadOverview()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to start interview session.'
      setStartError(msg)
      showToast(msg, 'error')
    } finally {
      setStarting(false)
    }
  }

  const handleAnswerChange = (val: string) => {
    setAnswerDraft(val)
    if (activeSession) {
      const q = activeSession.questions[currentIndex]
      if (q) writeDraft(activeSession.id, q.id, val)
    }
  }

  const handleSubmitAnswer = async () => {
    if (!activeSession || submitting) return
    const currentQ = activeSession.questions[currentIndex]
    if (!currentQ) return
    if (answerDraft.trim().length < 10) {
      setEvalError('Please write at least 10 characters so your answer can be evaluated fairly.')
      return
    }

    setEvalError(null)
    setPendingFollowUp(null)
    setSubmitting(true)
    try {
      const res = await apiFetch<{
        evaluated_question: MockInterviewQuestionDTO
        follow_up_question: MockInterviewQuestionDTO | null
        session: MockInterviewDetailDTO | null
      }>(`/interviews/sessions/${activeSession.id}/questions/${currentQ.id}/answer`, {
        method: 'POST',
        body: JSON.stringify({ answer: answerDraft.trim() }),
      })

      writeDraft(activeSession.id, currentQ.id, '')
      if (res.session) {
        setActiveSession(res.session)
      }
      if (res.follow_up_question) {
        setPendingFollowUp(res.follow_up_question)
        showToast('Answer evaluated! An adaptive follow-up question was added.', 'info')
      } else {
        showToast('Answer evaluated. Review your feedback before continuing.', 'success')
      }
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Unable to evaluate your answer right now. Your draft is saved safely.'
      setEvalError(msg)
      showToast('Your answer is saved safely — please retry evaluation.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleNextQuestion = () => {
    if (!activeSession) return
    setEvalError(null)
    setPendingFollowUp(null)
    const nextIdx = currentIndex + 1
    if (nextIdx < activeSession.questions.length) {
      setCurrentIndex(nextIdx)
      syncDraftForQuestion(activeSession, nextIdx)
    }
  }

  const handleCompleteInterview = async () => {
    if (!activeSession || completing) return
    setCompleting(true)
    setEvalError(null)
    try {
      const completed = await apiFetch<MockInterviewDetailDTO>(
        `/interviews/sessions/${activeSession.id}/complete`,
        { method: 'POST' },
      )
      setActiveSession(completed)
      setView('report')
      showToast('Final interview report generated and saved!', 'success')
      void loadOverview()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate final report.'
      setEvalError(msg)
      showToast(msg, 'error')
    } finally {
      setCompleting(false)
    }
  }

  const handleDeleteSession = async (sessionId: number) => {
    try {
      await apiFetch<void>(`/interviews/sessions/${sessionId}`, { method: 'DELETE' })
      showToast('Interview session deleted.', 'success')
      if (activeSession?.id === sessionId) {
        setActiveSession(null)
        setView('history')
      }
      await loadOverview()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete session.', 'error')
    }
  }

  if (loading || !overview) {
    return (
      <StudentShell>
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-[20px] bg-surface-muted" />
          <div className="h-72 animate-pulse rounded-[20px] bg-surface-muted" />
        </div>
      </StudentShell>
    )
  }

  const currentQuestion = activeSession?.questions[currentIndex] ?? null
  const isCurrentEvaluated = currentQuestion?.answer_status === 'evaluated'
  const totalQuestions = activeSession?.questions.length ?? 0
  const evaluatedCount =
    activeSession?.questions.filter((q) => q.answer_status === 'evaluated').length ?? 0
  const isLastQuestion = totalQuestions > 0 && currentIndex >= totalQuestions - 1
  const progressPct = totalQuestions > 0 ? Math.round(((currentIndex + 1) / totalQuestions) * 100) : 0

  return (
    <StudentShell>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#E3EDE6] px-3 py-0.5 text-[11px] font-bold text-[#174B3A] dark:bg-[#21372E] dark:text-[#83A98C]">
                {activeSession ? activeSession.career_role_title : overview.default_career_role_title}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-3 py-0.5 text-[11px] font-semibold text-content-secondary">
                <MessageSquareText className="h-3 w-3" /> Adaptive Text Practice
              </span>
            </div>
            <h1 className="mt-1.5 text-2xl font-extrabold text-content-primary sm:text-3xl">
              AI Mock Interview
            </h1>
            <p className="mt-1 text-sm text-content-secondary">
              Practice role-specific technical and behavioral interviews with criterion-based AI feedback and adaptive follow-up questions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              leftIcon={<Map className="h-4 w-4" />}
              onClick={() => navigate('/roadmap')}
            >
              Learning Roadmap
            </Button>
          </div>
        </div>

        {/* Navigation Tabs (Setup / History / Active) */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Mock interview views">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'setup'}
            onClick={() => setView('setup')}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              view === 'setup'
                ? 'bg-[#174B3A] text-white shadow-sm'
                : 'border border-border-subtle bg-surface text-content-secondary hover:border-border-strong'
            }`}
          >
            New Interview Setup
          </button>
          {activeSession && activeSession.status !== 'completed' && (
            <button
              type="button"
              role="tab"
              aria-selected={view === 'runner'}
              onClick={() => setView('runner')}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                view === 'runner'
                  ? 'bg-[#174B3A] text-white shadow-sm'
                  : 'border border-border-subtle bg-surface text-content-secondary hover:border-border-strong'
              }`}
            >
              Active Session ({evaluatedCount}/{totalQuestions})
            </button>
          )}
          {activeSession?.status === 'completed' && (
            <button
              type="button"
              role="tab"
              aria-selected={view === 'report'}
              onClick={() => setView('report')}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                view === 'report'
                  ? 'bg-[#174B3A] text-white shadow-sm'
                  : 'border border-border-subtle bg-surface text-content-secondary hover:border-border-strong'
              }`}
            >
              Latest Report
            </button>
          )}
          <button
            type="button"
            role="tab"
            aria-selected={view === 'history'}
            onClick={() => setView('history')}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              view === 'history'
                ? 'bg-[#174B3A] text-white shadow-sm'
                : 'border border-border-subtle bg-surface text-content-secondary hover:border-border-strong'
            }`}
          >
            History ({overview.history.length})
          </button>
        </div>

        {/* Start Error */}
        {startError && view === 'setup' && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-bold">Could not start interview session</p>
              <p className="mt-0.5">{startError}</p>
            </div>
          </div>
        )}

        {/* Views */}
        {view === 'setup' && (
          <InterviewSetupPanel
            overview={overview}
            starting={starting}
            onStart={handleStartInterview}
            onResumeInProgress={(id) => void openSession(id)}
          />
        )}

        {view === 'runner' && activeSession && currentQuestion && (
          <div className="space-y-5">
            {/* Progress Bar Card */}
            <div className="rounded-[20px] border border-border-subtle bg-surface p-4 shadow-card sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#174B3A] dark:text-[#83A98C]">
                    Question {currentIndex + 1} of {totalQuestions}
                    {currentQuestion.is_follow_up ? ' · Adaptive Follow-Up' : ''}
                  </p>
                  <p className="text-[11px] text-content-muted">
                    {evaluatedCount} evaluated · {activeSession.follow_ups_used}/
                    {activeSession.max_follow_ups} adaptive follow-ups used
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<PauseCircle className="h-3.5 w-3.5" />}
                    onClick={() => {
                      showToast('Progress saved. You can continue anytime from Setup or History.', 'info')
                      void loadOverview()
                      setView('setup')
                    }}
                  >
                    Pause & Save
                  </Button>
                  {evaluatedCount >= 1 && (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={completing}
                      onClick={() => void handleCompleteInterview()}
                    >
                      {completing ? 'Generating…' : 'Finish Early & Report'}
                    </Button>
                  )}
                </div>
              </div>
              <div className="mt-3">
                <ProgressBar value={progressPct} tone="purple" ariaLabel="Interview progress" />
              </div>
            </div>

            {/* Active Question Card */}
            <section className="rounded-[22px] border border-border-subtle bg-surface p-5 shadow-card sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                    currentQuestion.question_type === 'technical'
                      ? 'bg-[#E3EDE6]/60 text-[#1E4637] dark:bg-[#21372E] dark:text-[#EBD6A5]'
                      : 'bg-[#E3EDE6] text-[#20352C] dark:bg-[#342C1C] dark:text-[#EBD6A5]'
                  }`}
                >
                  {currentQuestion.question_type}
                </span>
                <span className="rounded-full bg-[#E3EDE6] px-2.5 py-0.5 text-[11px] font-bold text-[#20352C] dark:bg-[#21372E] dark:text-[#83A98C]">
                  {currentQuestion.competency_focus}
                </span>
                {currentQuestion.is_follow_up && (
                  <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
                    Adaptive Follow-Up
                  </span>
                )}
              </div>

              {currentQuestion.is_follow_up && currentQuestion.follow_up_reason && (
                <p className="mt-3 rounded-xl bg-surface-muted/50 px-3 py-2 text-xs text-content-secondary">
                  <strong className="text-content-primary">Why this follow-up:</strong>{' '}
                  {currentQuestion.follow_up_reason}
                </p>
              )}

              <h2 className="mt-4 text-lg font-extrabold leading-snug text-content-primary sm:text-xl">
                {currentQuestion.question_text}
              </h2>

              {!isCurrentEvaluated && (
                <div className="mt-5 space-y-3">
                  <label
                    htmlFor="mock-interview-answer"
                    className="block text-xs font-bold text-content-primary"
                  >
                    Your Answer
                  </label>
                  <textarea
                    id="mock-interview-answer"
                    rows={6}
                    value={answerDraft}
                    maxLength={5000}
                    disabled={submitting}
                    onChange={(e) => handleAnswerChange(e.target.value)}
                    placeholder={
                      currentQuestion.question_type === 'behavioral'
                        ? 'Structure your response using Situation, Task, Action, and Result (using your real coursework or experiences)…'
                        : 'Explain the concept clearly, justify your reasoning, and share any practical example or approach you would apply…'
                    }
                    className="w-full rounded-2xl border border-border-subtle bg-surface p-4 text-sm leading-relaxed text-content-primary focus:border-[#174B3A] focus:outline-none disabled:opacity-60"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-content-muted">
                    <span>
                      {answerDraft.trim().split(/\s+/).filter(Boolean).length} words ·{' '}
                      {answerDraft.length.toLocaleString()} / 5,000 characters (draft auto-saved)
                    </span>
                    <Button
                      disabled={submitting || answerDraft.trim().length < 10}
                      leftIcon={<Send className={`h-4 w-4 ${submitting ? 'animate-pulse' : ''}`} />}
                      onClick={() => void handleSubmitAnswer()}
                    >
                      {submitting ? 'Evaluating Answer…' : 'Submit Answer'}
                    </Button>
                  </div>
                </div>
              )}

              {evalError && (
                <div
                  role="alert"
                  className="mt-4 flex flex-col justify-between gap-2 rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs text-red-700 sm:flex-row sm:items-center dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{evalError}</span>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="shrink-0 whitespace-nowrap"
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                    disabled={submitting}
                    onClick={() => void handleSubmitAnswer()}
                  >
                    Retry Evaluation
                  </Button>
                </div>
              )}
            </section>

            {/* Immediate AI Feedback Review */}
            {isCurrentEvaluated && (
              <div className="space-y-4">
                <InterviewFeedbackCard question={currentQuestion} />

                {pendingFollowUp && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-[#174B3A]/30 bg-[#E3EDE6]/50 p-4 text-xs dark:border-[#3B574B]/40 dark:bg-[#21372E]/55">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#174B3A] dark:text-[#83A98C]" />
                    <div>
                      <p className="font-extrabold text-content-primary">
                        Adaptive Follow-Up Added Next
                      </p>
                      <p className="mt-0.5 text-content-secondary">
                        Based on your response, a focused follow-up question has been inserted right after this question so you can deepen your answer.
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-3">
                  {!isLastQuestion ? (
                    <Button
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                      onClick={handleNextQuestion}
                    >
                      {pendingFollowUp ? 'Continue to Follow-Up' : 'Next Question'}
                    </Button>
                  ) : (
                    <Button
                      leftIcon={<CheckCircle2 className="h-4 w-4" />}
                      disabled={completing}
                      onClick={() => void handleCompleteInterview()}
                    >
                      {completing ? 'Generating Final Report…' : 'Complete & Generate Report'}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {view === 'report' && activeSession?.status === 'completed' && (
          <InterviewReportPanel
            session={activeSession}
            comparison={overview.comparison_metrics}
            onStartNew={() => {
              setActiveSession(null)
              setView('setup')
            }}
          />
        )}

        {view === 'history' && (
          <InterviewHistoryPanel
            history={overview.history}
            onOpenSession={(id) => void openSession(id)}
            onDeleteSession={handleDeleteSession}
          />
        )}
      </div>
    </StudentShell>
  )
}

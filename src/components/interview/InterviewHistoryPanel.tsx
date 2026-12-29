import { useState } from 'react'
import { Eye, History, PlayCircle, Trash2 } from 'lucide-react'
import { Button } from '../ui'
import type { MockInterviewSummaryDTO } from '../../types/api'

interface InterviewHistoryPanelProps {
  history: MockInterviewSummaryDTO[]
  onOpenSession: (sessionId: number) => void
  onDeleteSession: (sessionId: number) => Promise<void>
}

export function InterviewHistoryPanel({
  history,
  onOpenSession,
  onDeleteSession,
}: InterviewHistoryPanelProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const handleConfirmDelete = async (id: number) => {
    setDeletingId(id)
    try {
      await onDeleteSession(id)
    } finally {
      setDeletingId(null)
      setConfirmDeleteId(null)
    }
  }

  return (
    <section className="rounded-[20px] border border-border-subtle bg-surface p-5 shadow-card">
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-[#6542C8] dark:text-[#B49BFF]" />
        <h2 className="text-sm font-extrabold text-content-primary">
          Interview History ({history.length})
        </h2>
      </div>
      <p className="mt-1 text-xs text-content-secondary">
        All mock interview sessions, answers, and AI reports stay saved privately in your account across logins and server restarts.
      </p>

      {history.length === 0 ? (
        <div className="mt-4 rounded-2xl bg-surface-muted/45 p-8 text-center">
          <p className="text-sm font-bold text-content-primary">No mock interviews yet</p>
          <p className="mt-1 text-xs text-content-muted">
            Configure your first session in the Setup tab to practice realistic questions and receive AI feedback.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-2.5">
          {history.map((item) => {
            const isCompleted = item.status === 'completed'
            const confirming = confirmDeleteId === item.id
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-border-subtle bg-surface-muted/20 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-extrabold text-content-primary">
                      {item.career_role_title} ·{' '}
                      <span className="capitalize">{item.interview_type}</span>
                    </p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        isCompleted
                          ? 'bg-[#D9F4E8] text-[#175A3E] dark:bg-[#183A31] dark:text-emerald-200'
                          : 'bg-[#FFF0C2] text-[#7A5900] dark:bg-[#3D3522] dark:text-[#FFF0C2]'
                      }`}
                    >
                      {isCompleted ? 'Completed' : 'In Progress'}
                    </span>
                    <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-semibold capitalize text-content-secondary">
                      {item.difficulty}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-content-muted">
                    {item.question_count} core Qs · Created{' '}
                    {new Date(item.created_at).toLocaleString()}
                    {isCompleted && item.overall_score !== null && (
                      <>
                        {' '}
                        · Overall:{' '}
                        <strong className="text-content-primary">
                          {item.overall_score.toFixed(0)}/100
                        </strong>
                        {item.communication_score !== null && (
                          <>
                            {' '}
                            · Comm:{' '}
                            <strong className="text-content-primary">
                              {item.communication_score.toFixed(0)}/100
                            </strong>
                          </>
                        )}
                      </>
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant={isCompleted ? 'secondary' : 'primary'}
                    leftIcon={
                      isCompleted ? (
                        <Eye className="h-3.5 w-3.5" />
                      ) : (
                        <PlayCircle className="h-3.5 w-3.5" />
                      )
                    }
                    onClick={() => onOpenSession(item.id)}
                  >
                    {isCompleted ? 'View Report' : 'Continue'}
                  </Button>
                  {confirming ? (
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={deletingId === item.id}
                        onClick={() => void handleConfirmDelete(item.id)}
                      >
                        {deletingId === item.id ? 'Deleting…' : 'Confirm'}
                      </Button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 text-xs font-semibold text-content-muted hover:text-content-primary"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Delete ${item.career_role_title} interview session`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface text-content-muted transition hover:border-red-300 hover:bg-red-50 hover:text-red-600 dark:hover:border-red-800 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

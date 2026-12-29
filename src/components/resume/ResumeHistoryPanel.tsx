import { useState } from 'react'
import { Eye, Trash2, History } from 'lucide-react'
import { Button } from '../ui'
import type { ResumeAnalysisSummaryDTO } from '../../types/api'

interface ResumeHistoryPanelProps {
  history: ResumeAnalysisSummaryDTO[]
  activeAnalysisId: number | null
  onSelectAnalysis: (analysisId: number) => void
  onDeleteAnalysis: (analysisId: number) => Promise<void>
}

export function ResumeHistoryPanel({
  history,
  activeAnalysisId,
  onSelectAnalysis,
  onDeleteAnalysis,
}: ResumeHistoryPanelProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const handleConfirmDelete = async (id: number) => {
    setDeletingId(id)
    try {
      await onDeleteAnalysis(id)
    } finally {
      setDeletingId(null)
      setConfirmDeleteId(null)
    }
  }

  return (
    <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-[#6542C8] dark:text-[#B49BFF]" />
        <h3 className="text-sm font-extrabold text-content-primary">
          Saved Analysis History ({history.length})
        </h3>
      </div>
      <p className="mt-1 text-xs text-content-secondary">
        Previous evaluations stay securely stored in your CareerMate account across sessions and updates.
      </p>

      {history.length === 0 ? (
        <p className="mt-4 rounded-xl bg-surface-muted/50 p-6 text-center text-xs text-content-muted">
          No saved resume evaluations yet. Upload a PDF or DOCX resume and run AI Analysis to begin your history.
        </p>
      ) : (
        <div className="mt-4 space-y-2.5">
          {history.map((item) => {
            const isCurrent = item.id === activeAnalysisId
            const confirming = confirmDeleteId === item.id
            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${
                  isCurrent
                    ? 'border-[#6542C8] bg-[#E9DFFF]/30 dark:border-[#9B7AEA] dark:bg-[#2F2957]/40'
                    : 'border-border-subtle bg-surface-muted/20'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-extrabold text-content-primary">
                      {item.resume_filename || 'Uploaded Resume'}
                    </p>
                    {isCurrent && (
                      <span className="rounded-full bg-[#6542C8] px-2 py-0.5 text-[10px] font-bold text-white">
                        Viewing
                      </span>
                    )}
                    <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-semibold text-content-secondary">
                      {item.career_role_title}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-content-muted">
                    {new Date(item.created_at).toLocaleString()} · Quality:{' '}
                    <strong className="text-content-primary">
                      {item.overall_quality_score.toFixed(0)}/100
                    </strong>{' '}
                    · Relevance:{' '}
                    <strong className="text-content-primary">
                      {item.career_relevance_score.toFixed(0)}/100
                    </strong>{' '}
                    · Match:{' '}
                    <strong className="text-content-primary">
                      {item.skills_match_pct.toFixed(0)}%
                    </strong>
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant={isCurrent ? 'secondary' : 'primary'}
                    leftIcon={<Eye className="h-3.5 w-3.5" />}
                    onClick={() => onSelectAnalysis(item.id)}
                  >
                    {isCurrent ? 'Active' : 'View Report'}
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
                      aria-label={`Delete analysis for ${item.resume_filename || 'resume'}`}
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
    </div>
  )
}

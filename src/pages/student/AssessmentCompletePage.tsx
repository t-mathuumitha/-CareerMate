import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Award, CheckCircle2, Zap } from 'lucide-react'
import { StudentShell } from '../../components/layout/StudentShell'
import { Button } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { apiFetch } from '../../services/apiClient'
import type { AssessmentResultDTO } from '../../types/api'

export function AssessmentCompletePage() {
  const { attemptId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { refreshUser } = useAuth()
  const stateResult = (location.state as { result?: AssessmentResultDTO } | null)?.result
  const [result, setResult] = useState<AssessmentResultDTO | null>(stateResult || null)

  useEffect(() => {
    void refreshUser()
    if (!result && attemptId) {
      apiFetch<AssessmentResultDTO>(`/assessments/results/${attemptId}`).then(setResult)
    }
  }, [attemptId, refreshUser, result])

  return (
    <StudentShell>
      <div className="mx-auto flex max-w-xl flex-col items-center py-8 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-[#83A98C] bg-sage-wash text-sage-ink">
          <CheckCircle2 className="h-8 w-8" />
        </div>

        <h1 className="font-editorial mt-5 text-2xl font-semibold tracking-tight text-content-primary sm:text-3xl">
          Assessment completed.
        </h1>
        <p className="mt-2 text-sm text-content-secondary">
          Your results are ready. See how your demonstrated skills compare with industry expectations.
        </p>

        {result && (
          <>
            <div className="mt-6 w-full rounded-xl border border-border-subtle bg-surface-card p-5 text-left shadow-card">
              <p className="border-b border-border-subtle pb-2.5 text-sm font-bold text-content-primary">
                Assessment Summary
              </p>
              <dl className="mt-3.5 space-y-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-content-muted">Assessment</dt>
                  <dd className="font-semibold text-content-primary">{result.career_role_title} Competencies</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-content-muted">Questions answered</dt>
                  <dd className="tabular-nums font-semibold text-content-primary">
                    {result.answered_count !== null && result.answered_count !== undefined
                      ? `${result.answered_count} of ${result.total_questions}`
                      : `${result.total_questions}`}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-content-muted">Overall score</dt>
                  <dd className="tabular-nums font-bold text-accent-text">{result.overall_score_pct.toFixed(0)}%</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-content-muted">Completed on</dt>
                  <dd className="tabular-nums font-semibold text-content-primary">
                    {new Date(result.evaluated_at).toLocaleDateString()}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-content-muted">Results</dt>
                  <dd className="font-semibold text-sage-ink">Available now</dd>
                </div>
              </dl>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2.5 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#174B3A] bg-[#E3EDE6] px-3 py-1.5 text-[#20352C] dark:border-[#52452B] dark:bg-[#342C1C] dark:text-[#EBD6A5] tabular-nums">
                <Zap className="h-3.5 w-3.5" /> +{result.xp_awarded} XP
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-sage-wash px-3 py-1.5 text-sage-ink">
                <Award className="h-3.5 w-3.5" /> Assessment Snapshot Saved
              </span>
            </div>
          </>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={() => navigate(`/assessment/results/${attemptId}`)}>
            View My Results
          </Button>
          <Button variant="secondary" onClick={() => navigate('/dashboard')}>
            Return to Dashboard
          </Button>
        </div>
      </div>
    </StudentShell>
  )
}

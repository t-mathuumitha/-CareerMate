import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Trophy } from 'lucide-react'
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
      <div className="mx-auto flex max-w-xl flex-col items-center py-6 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FFF0C2] text-[#7A5900] shadow-card dark:bg-[#3D3522] dark:text-[#FFF0C2]">
          <Trophy className="h-10 w-10" />
        </div>

        <h1 className="mt-5 text-2xl font-extrabold text-content-primary sm:text-3xl">
          Great job! You've completed your assessment. 🎉
        </h1>
        <p className="mt-1.5 text-sm text-content-secondary">
          Your results are ready. See how your skills compare with industry expectations.
        </p>

        {result && (
          <>
            <div className="mt-6 w-full rounded-[20px] border border-border-subtle bg-surface p-5 text-left shadow-card">
              <p className="text-sm font-bold text-content-primary">Assessment Summary</p>
              <dl className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-content-muted">Assessment</dt>
                  <dd className="font-bold text-content-primary">{result.career_role_title} Competencies</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-content-muted">Questions answered</dt>
                  <dd className="font-bold text-content-primary">
                    {result.answered_count !== null && result.answered_count !== undefined
                      ? `${result.answered_count} of ${result.total_questions}`
                      : `${result.total_questions}`}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-content-muted">Overall score</dt>
                  <dd className="font-bold text-[#6542C8] dark:text-[#B49BFF]">{result.overall_score_pct.toFixed(0)}%</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-content-muted">Completed on</dt>
                  <dd className="font-bold text-content-primary">
                    {new Date(result.evaluated_at).toLocaleDateString()}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-content-muted">Results</dt>
                  <dd className="font-bold text-emerald-600 dark:text-emerald-300">Available now</dd>
                </div>
              </dl>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2.5 text-xs font-bold">
              <span className="rounded-full bg-[#FFF0C2] px-3.5 py-1.5 text-[#7A5900] dark:bg-[#3D3522] dark:text-[#FFF0C2]">
                ⚡ +{result.xp_awarded} XP
              </span>
              <span className="rounded-full bg-[#E9DFFF] px-3.5 py-1.5 text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]">
                🏅 Assessment Snapshot Saved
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

import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Target } from 'lucide-react'
import { StudentShell } from '../../components/layout/StudentShell'
import { Button, ProgressBar, StatusBadge } from '../../components/ui'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../services/apiClient'
import type { AssessmentResultDTO } from '../../types/api'

export function AssessmentResultsPage() {
  const { attemptId } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [result, setResult] = useState<AssessmentResultDTO | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!attemptId) return
    apiFetch<AssessmentResultDTO>(`/assessments/results/${attemptId}`)
      .then(setResult)
      .catch((err) => showToast(err instanceof Error ? err.message : 'Unable to load assessment results.', 'error'))
      .finally(() => setLoading(false))
  }, [attemptId, showToast])

  if (loading || !result) {
    return (
      <StudentShell>
        <div className="h-72 animate-pulse rounded-[22px] bg-surface-muted" />
      </StudentShell>
    )
  }

  const strongCategories = result.category_breakdown.filter((c) => c.status === 'strong' || c.status === 'good')
  const improveCategories = result.category_breakdown.filter(
    (c) => c.status === 'needs_improvement' || c.status === 'missing_skill'
  )
  const isCategoryPractice = result.attempt_scope === 'category'
  const answeredCount = result.answered_count ?? result.total_questions

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="flex items-center gap-2 text-2xl font-extrabold text-content-primary sm:text-3xl">
                Assessment Results <Target className="h-6 w-6 text-[#6542C8]" />
              </h1>
              <span className="rounded-full bg-[#E9DFFF] px-3 py-1 text-[11px] font-bold text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]">
                {isCategoryPractice
                  ? `Category Practice${result.category_name ? ` · ${result.category_name}` : ''}`
                  : 'Full Assessment'}
              </span>
            </div>
            <p className="mt-1 text-xs text-content-secondary">
              {result.career_role_title} Assessment · Completed{' '}
              {new Date(result.evaluated_at).toLocaleDateString()}
            </p>
          </div>
          <Button onClick={() => navigate('/skill-gap')} rightIcon={<ArrowRight className="h-4 w-4" />}>
            View Skill Gap Analysis
          </Button>
        </div>

        {/* Performance Hero & Competency Breakdown (Figma Page 06) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-[20px] bg-gradient-to-br from-[#6542C8] to-[#5233AA] p-6 text-white shadow-card lg:col-span-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#E9DFFF]">
                Attempt performance snapshot
              </p>
              <p className="mt-2 text-5xl font-extrabold">{result.overall_score_pct.toFixed(0)}%</p>
              <p className="mt-1 text-xs text-[#E9DFFF]">
                {answeredCount < result.total_questions
                  ? `${result.correct_count} correct of ${answeredCount} answered (${result.total_questions} total)`
                  : `${result.correct_count} of ${result.total_questions} questions answered correctly`}
              </p>

              <div className="mt-5 space-y-2.5 text-xs">
                <div className="flex justify-between rounded-xl bg-white/15 px-3.5 py-2.5">
                  <span>Objective questions</span>
                  <span className="font-bold">
                    {result.objective_score_pct !== null
                      ? `${result.objective_score_pct.toFixed(0)}%`
                      : 'Not Yet Assessed'}
                  </span>
                </div>
                <div className="flex justify-between rounded-xl bg-white/15 px-3.5 py-2.5">
                  <span>Scenario-based questions</span>
                  <span className="font-bold">
                    {result.scenario_score_pct !== null
                      ? `${result.scenario_score_pct.toFixed(0)}%`
                      : 'Not Yet Assessed'}
                  </span>
                </div>
                <div className="flex justify-between rounded-xl bg-white/15 px-3.5 py-2.5">
                  <span>Snapshot Industry Match</span>
                  <span className="font-bold">
                    {result.industry_skill_match_pct !== null
                      ? `${result.industry_skill_match_pct.toFixed(1)}%`
                      : 'Not Yet Assessed'}
                  </span>
                </div>
                <div className="flex justify-between rounded-xl bg-white/15 px-3.5 py-2.5">
                  <span>Snapshot Career Readiness</span>
                  <span className="font-bold">
                    {result.career_readiness_score !== null
                      ? `${result.career_readiness_score.toFixed(1)} / 100`
                      : 'Not Yet Assessed'}
                  </span>
                </div>
                <div className="flex justify-between rounded-xl bg-white/15 px-3.5 py-2.5">
                  <span>Time taken</span>
                  <span className="font-bold">
                    {result.duration_seconds ? `${Math.max(1, Math.round(result.duration_seconds / 60))} min` : 'Recorded'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-[#FFF0C2] px-3.5 py-2 text-center text-xs font-bold text-[#242344]">
              🎉 +{result.xp_awarded} XP awarded for this assessment!
            </div>
          </div>

          <div className="rounded-[20px] border border-border-subtle bg-surface p-5 shadow-card lg:col-span-8">
            <h2 className="text-base font-bold text-content-primary">Competency-wise Scores</h2>
            <div className="mt-4 space-y-4">
              {result.category_breakdown.map((cat) => (
                <div key={cat.category_id} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12 sm:gap-3">
                  <span className="text-xs font-semibold text-content-primary sm:col-span-3">
                    {cat.category_name}
                  </span>
                  <div className="sm:col-span-4">
                    <ProgressBar
                      value={cat.score_pct}
                      tone={cat.score_pct === null ? 'blue' : 'purple'}
                      ariaLabel={cat.category_name}
                    />
                  </div>
                  <span className="text-xs font-bold text-content-primary sm:col-span-1">
                    {cat.score_pct !== null ? `${cat.score_pct.toFixed(0)}%` : '—'}
                  </span>
                  <span className="text-[11px] text-content-muted sm:col-span-2">
                    {cat.total_questions > 0 && cat.score_pct !== null
                      ? `${cat.correct_count}/${cat.total_questions} correct`
                      : 'Not Yet Assessed'}
                  </span>
                  <div className="sm:col-span-2 sm:flex sm:justify-end">
                    <StatusBadge status={cat.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Per-Skill Evidence Breakdown */}
        {result.skill_results.length > 0 && (
          <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
            <h2 className="text-base font-bold text-content-primary">Skill-level Evidence</h2>
            <p className="mt-1 text-xs text-content-muted">
              Proficiency tiers are fixed (80–100% Strong · 65–79% Good · below 65% Needs Improvement). Target status is shown separately.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {result.skill_results.map((sk) => (
                <div
                  key={sk.skill_id}
                  className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface-muted/40 p-3.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-content-primary">{sk.skill_name_snapshot}</p>
                      <p className="text-[11px] text-content-muted">{sk.category_name_snapshot}</p>
                    </div>
                    <StatusBadge status={sk.assessment_status} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-content-primary">
                      {sk.score_pct !== null ? `${sk.score_pct.toFixed(0)}%` : 'Not Yet Assessed'}
                    </span>
                    <span className="text-[11px] text-content-muted">
                      Target {sk.target_score_pct_snapshot.toFixed(0)}%
                    </span>
                    {typeof sk.meets_target === 'boolean' && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          sk.meets_target
                            ? 'bg-[#D9F4E8] text-[#175A3E] dark:bg-[#183A31] dark:text-emerald-200'
                            : 'bg-[#FFF0C2] text-[#7A5900] dark:bg-[#3D3522] dark:text-[#FFF0C2]'
                        }`}
                      >
                        {sk.meets_target ? 'Meets Target' : 'Below Target'}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Strong Areas | Improvement Areas | What happens next? */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
            <h2 className="text-sm font-bold text-content-primary">💪 Strong Areas</h2>
            <div className="mt-3 space-y-2">
              {strongCategories.length > 0 ? (
                strongCategories.map((c) => (
                  <div
                    key={c.category_id}
                    className="flex justify-between rounded-xl bg-[#D9F4E8] px-3.5 py-2.5 text-xs font-semibold text-[#175A3E] dark:bg-[#183A31] dark:text-emerald-200"
                  >
                    <span>{c.category_name}</span>
                    <span>{c.score_pct?.toFixed(0)}%</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-content-muted">Keep practicing to move categories above 65%.</p>
              )}
            </div>
          </div>

          <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
            <h2 className="text-sm font-bold text-content-primary">📈 Improvement Areas</h2>
            <div className="mt-3 space-y-2">
              {improveCategories.length > 0 ? (
                improveCategories.map((c) => (
                  <div
                    key={c.category_id}
                    className="flex justify-between rounded-xl bg-[#FFF0C2] px-3.5 py-2.5 text-xs font-semibold text-[#7A5900] dark:bg-[#3D3522] dark:text-[#FFF0C2]"
                  >
                    <span>{c.category_name}</span>
                    <span>{c.score_pct?.toFixed(0)}%</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-content-muted">All assessed categories scored 65% or higher.</p>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-[18px] border border-border-subtle bg-[#E9DFFF]/55 p-5 shadow-card dark:bg-[#2F2957]/60">
            <div>
              <h2 className="text-sm font-bold text-content-primary">What happens next?</h2>
              <p className="mt-2 text-xs leading-relaxed text-content-secondary">
                Skill Gap Analysis aggregates your latest demonstrated evidence per skill across submitted assessments using approved industry weights (0.50 Freq + 0.30 Recency + 0.20 Emphasis).
                Your Career Readiness Score is calculated separately.
              </p>
            </div>
            <Button fullWidth className="mt-4" onClick={() => navigate('/skill-gap')}>
              View Skill Gap Analysis
            </Button>
          </div>
        </div>
      </div>
    </StudentShell>
  )
}

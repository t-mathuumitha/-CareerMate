import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import { AlertTriangle, ArrowRight, CheckCircle2, HelpCircle, Info, Target } from 'lucide-react'
import { StudentShell } from '../../components/layout/StudentShell'
import { Button, DonutProgress, ProgressBar, StatusBadge } from '../../components/ui'
import { useTheme } from '../../contexts/ThemeContext'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../services/apiClient'
import type { SkillGapResponseDTO } from '../../types/api'

export function SkillGapPage() {
  const navigate = useNavigate()
  const { theme } = useTheme()
  const { showToast } = useToast()

  const [data, setData] = useState<SkillGapResponseDTO | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiFetch<SkillGapResponseDTO>('/skill-gap/analysis')
      .then(setData)
      .catch((err) => showToast(err instanceof Error ? err.message : 'Unable to load skill gap analysis.', 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  const isDark = theme === 'dark'

  if (loading || !data) {
    return (
      <StudentShell>
        <div className="h-80 animate-pulse rounded-xl bg-surface-muted" />
      </StudentShell>
    )
  }

  const unassessedCategories = data.category_comparisons.filter((c) => c.student_score_pct === null)
  const radarData = data.category_comparisons.map((cat) => ({
    subject: cat.category_name.replace(' Testing', '').replace(' Methodologies', ''),
    student: cat.student_score_pct,
    industry: cat.industry_requirement_pct,
  }))

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-editorial text-2xl font-semibold tracking-tight text-content-primary sm:text-3xl">
              Skill Gap Analysis
            </h1>
            <p className="mt-1 text-sm text-content-secondary">
              How your demonstrated QA skills compare with approved weighted industry requirements.
            </p>
          </div>
          <Button onClick={() => navigate('/roadmap')} rightIcon={<ArrowRight className="h-4 w-4" />}>
            View Learning Roadmap
          </Button>
        </div>

        {/* Top 3 Summary Cards: Match % | Separate Readiness /100 | Status Counts */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex items-center gap-4 rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card lg:col-span-4">
            <DonutProgress value={data.industry_skill_match_pct} size={92} strokeWidth={8} tone="burgundy" />
            <div>
              <p className="text-xs font-semibold text-content-secondary">Industry Skill Match</p>
              <p className="mt-0.5 tabular-nums text-xl font-bold text-accent-text">
                {data.industry_skill_match_pct !== null ? `${data.industry_skill_match_pct.toFixed(1)}%` : 'Not Yet Assessed'}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-content-muted">
                [Σ(Wᵢ × Sᵢ) / ΣWᵢ] × 100 across assessed skills with approved weights.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card lg:col-span-4">
            <DonutProgress value={data.career_readiness_score} size={92} strokeWidth={8} tone="sage" />
            <div>
              <p className="text-xs font-semibold text-content-secondary">Career Readiness Score</p>
              <p className="mt-0.5 tabular-nums text-xl font-bold text-sage-ink">
                {data.career_readiness_score !== null ? `${data.career_readiness_score.toFixed(1)} / 100` : 'Not Yet Assessed'}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-content-muted">
                Separate composite metric (re-normalized if scenario evidence is pending).
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card lg:col-span-4">
            <p className="text-xs font-semibold text-content-secondary">Status Summary</p>
            <div className="mt-3 space-y-1.5 text-xs">
              {(['strong', 'good', 'needs_improvement', 'not_yet_assessed'] as const).map((key) => (
                <div key={key} className="flex items-center justify-between">
                  <StatusBadge status={key} />
                  <span className="tabular-nums font-bold text-content-primary">{data.status_counts[key] ?? 0}</span>
                </div>
              ))}
              {(data.status_counts.missing_skill ?? 0) > 0 && (
                <div className="flex items-center justify-between">
                  <StatusBadge status="missing_skill" />
                  <span className="tabular-nums font-bold text-content-primary">{data.status_counts.missing_skill}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Methodology Notice Banner */}
        <div className="flex items-start gap-2.5 rounded-xl border border-border-subtle bg-sage-wash/55 p-4 text-xs text-content-secondary">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sage-ink" />
          <div className="space-y-1">
            <p>{data.methodology_notes}</p>
            <p className="text-[11px] text-content-muted">
              Aggregates your latest demonstrated evidence per skill across submitted assessments using current approved industry weights.
              {data.evidence_attempt_ids && data.evidence_attempt_ids.length > 0 && (
                <> Evidence sourced from {data.evidence_attempt_ids.length} attempt{data.evidence_attempt_ids.length > 1 ? 's' : ''}.</>
              )}
            </p>
          </div>
        </div>

        {/* Radar Chart + Paired Bar Chart */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card lg:col-span-5">
            <h2 className="text-sm font-bold text-content-primary">Skill Radar: You vs Industry</h2>
            <div className="mt-3 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} outerRadius="70%">
                  <PolarGrid stroke={isDark ? '#283E35' : '#E0DCD0'} />
                  <PolarAngleAxis
                    dataKey="subject"
                    tick={{ fill: isDark ? '#CFD8D1' : '#3E554B', fontSize: 11 }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 100]}
                    tick={{ fill: isDark ? '#9BAE9F' : '#5B7067', fontSize: 10 }}
                  />
                  <Radar
                    name="Your skill level"
                    dataKey="student"
                    stroke={isDark ? '#83A98C' : '#174B3A'}
                    fill={isDark ? '#83A98C' : '#174B3A'}
                    fillOpacity={0.38}
                    connectNulls={false}
                  />
                  <Radar
                    name="Industry requirement"
                    dataKey="industry"
                    stroke={isDark ? '#D6AD62' : '#83A98C'}
                    fill="#83A98C"
                    fillOpacity={0.22}
                  />
                  <Tooltip
                    formatter={(val, name) =>
                      val === null || val === undefined ? ['Not Yet Assessed', name] : [`${Number(val).toFixed(0)}%`, name]
                    }
                    contentStyle={{
                      backgroundColor: isDark ? '#20352C' : '#FFFFFF',
                      borderColor: isDark ? '#3B574B' : '#E0DCD0',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: isDark ? '#F4F1E8' : '#20352C',
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            {unassessedCategories.length > 0 && (
              <p className="mt-2 text-[11px] text-content-muted">
                Unassessed categories omitted from student radar polygon (never treated as 0%):{' '}
                {unassessedCategories.map((c) => c.category_name).join(', ')}.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card lg:col-span-7">
            <h2 className="text-sm font-bold text-content-primary">Student Skill Level vs Industry Requirement</h2>
            <div className="mt-4 space-y-4">
              {data.category_comparisons.map((cat) => (
                <div key={cat.category_id} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-content-primary">{cat.category_name}</span>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums font-bold text-content-secondary">
                        {cat.delta !== null ? (cat.delta >= 0 ? `+${cat.delta.toFixed(0)}` : cat.delta.toFixed(0)) : '—'}
                      </span>
                      <StatusBadge status={cat.status} />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <ProgressBar value={cat.student_score_pct} tone="purple" ariaLabel={`${cat.category_name} student score`} />
                    <ProgressBar value={cat.industry_requirement_pct} tone="blue" ariaLabel={`${cat.category_name} industry target`} />
                    <div className="flex justify-between tabular-nums text-[10px] text-content-muted">
                      <span>
                        You:{' '}
                        {cat.student_score_pct !== null ? `${cat.student_score_pct.toFixed(0)}%` : 'Not Yet Assessed'}
                      </span>
                      <span>Industry: {cat.industry_requirement_pct.toFixed(0)}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-content-muted">
              Top bar (deep emerald) = your demonstrated level · Bottom bar (soft emerald) = industry requirement target.
            </p>
          </div>
        </div>

        {/* Skill-wise Comparison Grid */}
        <div>
          <h2 className="mb-3 text-base font-bold text-content-primary">Skill-wise Comparison</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.skill_comparisons.map((s) => (
              <div
                key={s.skill_id}
                className="flex flex-col justify-between rounded-xl border border-border-subtle bg-surface-card p-4 shadow-card"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-content-primary">{s.skill_name}</h3>
                    <p className="text-[11px] text-content-muted">{s.category_name}</p>
                  </div>
                  <StatusBadge status={s.assessment_status} />
                </div>

                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-content-muted">You</span>
                    <div className="flex items-center gap-1.5">
                      {typeof s.meets_target === 'boolean' && (
                        <span
                          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                            s.meets_target
                              ? 'border-[#83A98C] bg-[#E3EDE6] text-[#174B3A] dark:border-[#52452B] dark:bg-[#21372E] dark:text-[#C7DDD0]'
                              : 'border-[#174B3A] bg-[#E3EDE6] text-[#20352C] dark:border-[#52452B] dark:bg-[#342C1C] dark:text-[#EBD6A5]'
                          }`}
                        >
                          {s.meets_target ? 'Meets Target' : 'Below Target'}
                        </span>
                      )}
                      <span className="tabular-nums font-bold text-content-primary">
                        {s.student_score_pct !== null ? `${s.student_score_pct.toFixed(0)}%` : 'Not Yet Assessed'}
                      </span>
                    </div>
                  </div>
                  <ProgressBar value={s.student_score_pct} tone="purple" ariaLabel={`${s.skill_name} score`} />
                  <div className="flex items-center justify-between">
                    <span className="text-content-muted">
                      Industry Target (
                      {s.industry_weight !== null ? `Wt ${s.industry_weight.toFixed(2)}` : 'Pending Weight'})
                    </span>
                    <span className="tabular-nums font-semibold text-content-secondary">{s.industry_target_pct.toFixed(0)}%</span>
                  </div>
                  <ProgressBar value={s.industry_target_pct} tone="blue" ariaLabel={`${s.skill_name} target`} />
                  {s.assessed_at && (
                    <p className="pt-1 text-[10px] text-content-muted">
                      Evidence: {new Date(s.assessed_at).toLocaleDateString()}
                      {s.attempt_scope === 'category'
                        ? ' · Category Practice'
                        : s.attempt_scope === 'full'
                          ? ' · Full Assessment'
                          : ''}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Strengths | Weaknesses | Unassessed Skills */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card">
            <h2 className="flex items-center gap-2 text-sm font-bold text-content-primary">
              <CheckCircle2 className="h-4 w-4 text-sage-ink" /> Strengths
            </h2>
            <div className="mt-3 space-y-2 text-xs">
              {data.strengths.length > 0 ? (
                data.strengths.map((s) => (
                  <div
                    key={s.skill_id}
                    className="flex items-center justify-between rounded-lg border border-[#83A98C] bg-[#E3EDE6] px-3 py-2 font-semibold text-[#174B3A] dark:border-[#52452B] dark:bg-[#21372E] dark:text-[#C7DDD0]"
                  >
                    <span>{s.skill_name}</span>
                    <span className="tabular-nums">{s.student_score_pct?.toFixed(0)}%</span>
                  </div>
                ))
              ) : (
                <p className="text-content-muted">No strong skills recorded yet.</p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card">
            <h2 className="flex items-center gap-2 text-sm font-bold text-content-primary">
              <AlertTriangle className="h-4 w-4 text-[#20352C] dark:text-[#EBD6A5]" /> Weaknesses
            </h2>
            <div className="mt-3 space-y-2 text-xs">
              {data.weaknesses.length > 0 ? (
                data.weaknesses.map((s) => (
                  <div
                    key={s.skill_id}
                    className="flex items-center justify-between rounded-lg border border-[#174B3A] bg-[#E3EDE6] px-3 py-2 font-semibold text-[#20352C] dark:border-[#52452B] dark:bg-[#342C1C] dark:text-[#EBD6A5]"
                  >
                    <span>{s.skill_name}</span>
                    <span className="tabular-nums">{s.student_score_pct?.toFixed(0)}%</span>
                  </div>
                ))
              ) : (
                <p className="text-content-muted">No skills in Needs Improvement.</p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card">
            <h2 className="flex items-center gap-2 text-sm font-bold text-content-primary">
              <HelpCircle className="h-4 w-4 text-content-muted" /> Unassessed Skills
            </h2>
            <div className="mt-3 space-y-2 text-xs">
              {[...data.unassessed_skills, ...data.missing_skills].length > 0 ? (
                [...data.unassessed_skills, ...data.missing_skills].map((s) => (
                  <div
                    key={s.skill_id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-surface-secondary px-3 py-2 font-medium"
                  >
                    <span className="truncate">{s.skill_name}</span>
                    <StatusBadge status={s.assessment_status} />
                  </div>
                ))
              ) : (
                <p className="text-content-muted">All QA skills assessed cleanly.</p>
              )}
            </div>
          </div>
        </div>

        {/* Priority Improvement Areas (Demonstrated Gaps Only) */}
        <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-bold text-content-primary">
            <Target className="h-4 w-4 text-accent-text" /> Priority Improvement Areas
          </h2>
          <p className="mt-1 text-xs text-content-muted">
            Only skills with demonstrated assessment evidence appear here. Unassessed skills are tracked separately below.
          </p>
          <div className="mt-4 space-y-3">
            {data.priority_gaps.length > 0 ? (
              data.priority_gaps.slice(0, 6).map((gap, idx) => (
                <div
                  key={gap.skill_id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-border-subtle bg-surface-secondary p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-accent text-xs font-bold text-[#FFFFFF] tabular-nums">
                        {idx + 1}
                      </span>
                      <p className="text-sm font-bold text-content-primary">
                        {gap.skill_name} · <span className="font-medium text-content-muted">{gap.category_name}</span>
                      </p>
                    </div>
                    <p className="pl-8 text-xs text-content-secondary">{gap.explanation}</p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 pl-8 sm:pl-0">
                    <span className="rounded-md border border-border-subtle bg-accent-wash px-2.5 py-1 tabular-nums text-xs font-semibold text-accent-text">
                      {gap.industry_weight !== null
                        ? `Industry weight ${gap.industry_weight.toFixed(2)}`
                        : 'Pending Weight'}
                    </span>
                    {gap.gap_value !== null ? (
                      <span className="rounded-md border border-[#174B3A] bg-[#E3EDE6] px-2.5 py-1 tabular-nums text-xs font-semibold text-[#20352C] dark:border-[#52452B] dark:bg-[#342C1C] dark:text-[#EBD6A5]">
                        Gap {gap.gap_value > 0 ? `-${gap.gap_value.toFixed(0)}` : `+${Math.abs(gap.gap_value).toFixed(0)}`}
                      </span>
                    ) : (
                      <StatusBadge status="not_yet_assessed" />
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="rounded-lg bg-surface-muted p-4 text-xs text-content-muted">
                No demonstrated skill gaps yet — complete an assessment to identify improvement priorities.
              </p>
            )}
          </div>
        </div>

        {/* Unassessed Skills (Pending Evidence) */}
        {(data.unassessed_priorities ?? data.unassessed_skills).length > 0 && (
          <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card">
            <h2 className="text-base font-bold text-content-primary">
              Unassessed Skills (Pending Evidence)
            </h2>
            <p className="mt-1 text-xs text-content-muted">
              Ordered by approved industry weight. These skills have no assessment evidence yet and are not counted as 0% or missing.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(data.unassessed_priorities ?? data.unassessed_skills).map((skill) => (
                <div
                  key={skill.skill_id}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-dashed border-border-strong bg-surface-secondary p-3.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-content-primary">{skill.skill_name}</p>
                      <p className="text-[11px] text-content-muted">{skill.category_name}</p>
                    </div>
                    <StatusBadge status="not_yet_assessed" />
                  </div>
                  <div className="flex items-center justify-between tabular-nums text-[11px] text-content-muted">
                    <span>
                      {skill.industry_weight !== null
                        ? `Weight ${skill.industry_weight.toFixed(2)}`
                        : 'Pending Weight'}
                    </span>
                    <span>Target {skill.industry_target_pct.toFixed(0)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </StudentShell>
  )
}

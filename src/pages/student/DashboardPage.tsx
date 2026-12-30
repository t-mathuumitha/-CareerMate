import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSearch,
  Lock,
  Map,
  MessageSquareText,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react'
import { StudentShell } from '../../components/layout/StudentShell'
import {
  Button,
  DonutProgress,
  MetricCard,
  ProgressBar,
  StatusBadge,
} from '../../components/ui'
import { apiFetch } from '../../services/apiClient'
import type { StudentDashboardDTO } from '../../types/api'

export function DashboardPage() {
  const navigate = useNavigate()
  const [data, setData] = useState<StudentDashboardDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    apiFetch<StudentDashboardDTO>('/student/dashboard')
      .then((res) => {
        if (active) setData(res)
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load dashboard.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <StudentShell>
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-xl bg-surface-muted" />
          ))}
        </div>
      ) : error || !data ? (
        <div className="rounded-xl border border-[#E4BFC3] bg-[#F8E9EA] p-6 text-sm font-medium text-[#174B3A] dark:border-[#5A3237] dark:bg-[#382023] dark:text-[#83A98C]">
          {error || 'Dashboard data unavailable.'}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top Greeting & CTA */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-editorial text-2xl font-semibold tracking-tight text-content-primary sm:text-3xl">
                  Your Readiness Overview
                </h1>
                {data.is_sample_user && (
                  <span className="rounded-md border border-[#174B3A] bg-[#E3EDE6] px-2.5 py-0.5 text-[11px] font-semibold text-[#20352C] dark:border-[#52452B] dark:bg-[#342C1C] dark:text-[#EBD6A5]">
                    Illustrative Sample Account
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-content-secondary">
                {data.selected_career_role_title
                  ? `Active pathway: ${data.selected_career_role_title}`
                  : 'Select your target career role (QA Engineer) to start tracking your readiness.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 xl:shrink-0 xl:flex-nowrap">
              <Button
                variant="secondary"
                className="shrink-0 whitespace-nowrap"
                leftIcon={<FileSearch className="h-4 w-4" />}
                onClick={() => navigate('/resume-analyzer')}
              >
                Resume Analyzer
              </Button>
              <Button
                variant="secondary"
                className="shrink-0 whitespace-nowrap"
                leftIcon={<MessageSquareText className="h-4 w-4" />}
                onClick={() => navigate('/mock-interview')}
              >
                Mock Interview
              </Button>
              <Button
                className="shrink-0 whitespace-nowrap"
                onClick={() =>
                  navigate(
                    data.completed_assessments_count === 0
                      ? data.selected_career_role_id
                        ? '/assessment'
                        : '/career-role'
                      : '/roadmap'
                  )
                }
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Continue Journey
              </Button>
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Industry Skill Match"
              value={
                data.industry_skill_match_pct !== null
                  ? `${data.industry_skill_match_pct.toFixed(0)}%`
                  : 'Not Yet Assessed'
              }
              subtitle="Weighted against approved industry skills"
              icon={<Target className="h-4 w-4" />}
              accent="lavender"
              onClick={() => navigate('/skill-gap')}
            />
            <MetricCard
              title="Career Readiness Score"
              value={
                data.career_readiness_score !== null
                  ? `${data.career_readiness_score.toFixed(0)} / 100`
                  : '—'
              }
              subtitle="Separate metric from documented evidence"
              icon={<Award className="h-4 w-4" />}
              accent="yellow"
              onClick={() => navigate('/skill-gap')}
            />
            <MetricCard
              title="Learning Progress"
              value={`${data.learning_progress_pct.toFixed(0)}%`}
              subtitle={`${data.completed_activities_count} of ${data.total_activities_count} roadmap activities completed`}
              icon={<BookOpen className="h-4 w-4" />}
              accent="blue"
              onClick={() => navigate('/roadmap')}
            />
            <MetricCard
              title="Completed Assessments"
              value={data.completed_assessments_count}
              subtitle={
                data.latest_assessment_date
                  ? `Latest: ${new Date(data.latest_assessment_date).toLocaleDateString()}`
                  : 'No completed assessment yet'
              }
              icon={<CheckCircle2 className="h-4 w-4" />}
              accent="mint"
              onClick={() => navigate('/reports')}
            />
          </div>

          {/* Main Grid: QA Competency Overview + Overall Skill Donut */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3.5">
                <h2 className="text-sm font-bold text-content-primary">
                  QA Competency Overview
                </h2>
                <Link to="/skill-gap" className="text-xs font-semibold text-accent-text hover:underline">
                  Detailed Skill Gap →
                </Link>
              </div>

              <div className="mt-4 space-y-3.5">
                {data.category_overview.map((cat) => (
                  <div
                    key={cat.category_id}
                    className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12 sm:gap-3"
                  >
                    <span className="text-xs font-semibold text-content-primary sm:col-span-3">
                      {cat.category_name}
                    </span>
                    <div className="sm:col-span-5">
                      <ProgressBar
                        value={cat.student_score_pct}
                        tone={cat.student_score_pct === null ? 'blue' : 'purple'}
                        ariaLabel={cat.category_name}
                      />
                    </div>
                    <span className="tabular-nums text-xs font-bold text-content-primary sm:col-span-1 sm:text-right">
                      {cat.student_score_pct !== null ? `${cat.student_score_pct.toFixed(0)}%` : '—'}
                    </span>
                    <div className="sm:col-span-3 sm:flex sm:justify-end">
                      <StatusBadge status={cat.status} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-4 border-t border-border-subtle pt-3 text-[11px] text-content-muted">
                Skills without assessment evidence show <strong>Not Yet Assessed</strong> (—), never zero.
              </p>
            </div>

            <div className="flex flex-col items-center justify-center rounded-xl border border-border-subtle bg-surface-card p-5 text-center shadow-card lg:col-span-4">
              <h2 className="text-sm font-bold text-content-primary">Overall Skill Coverage</h2>
              <div className="my-5">
                <DonutProgress value={data.overall_skill_coverage_pct} tone="sage" />
              </div>
              <p className="text-xs text-content-secondary">of QA skill areas covered with evidence</p>
              <span className="mt-3.5 inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-sage-wash/70 px-3 py-1 text-xs font-semibold text-sage-ink tabular-nums">
                <Sparkles className="h-3.5 w-3.5" />
                Level up in {data.xp_to_next_level} XP
              </span>
            </div>
          </div>

          {/* Middle 3 Cards: Strongest Skills | Skills Needing Improvement | Assessment Status */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card">
              <h2 className="flex items-center gap-2 text-sm font-bold text-content-primary">
                <TrendingUp className="h-4 w-4 text-sage-ink" /> Strongest Skills
              </h2>
              <div className="mt-3 space-y-2">
                {data.strongest_skills.length > 0 ? (
                  data.strongest_skills.map((s) => (
                    <div
                      key={s.skill_id}
                      className="flex items-center justify-between rounded-lg border border-[#83A98C] bg-[#E3EDE6] px-3.5 py-2 text-xs font-semibold text-[#174B3A] dark:border-[#52452B] dark:bg-[#21372E] dark:text-[#C7DDD0]"
                    >
                      <span className="truncate">{s.skill_name}</span>
                      <span className="tabular-nums">{s.student_score_pct?.toFixed(0)}%</span>
                    </div>
                  ))
                ) : (
                  <p className="rounded-lg bg-surface-muted p-3 text-xs text-content-muted">
                    Complete an assessment to reveal your strongest demonstrated skills.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card">
              <h2 className="flex items-center gap-2 text-sm font-bold text-content-primary">
                <Target className="h-4 w-4 text-[#20352C] dark:text-[#EBD6A5]" /> Skills Needing Improvement
              </h2>
              <div className="mt-3 space-y-2">
                {data.skills_needing_improvement.length > 0 ? (
                  data.skills_needing_improvement.map((s) => (
                    <div
                      key={s.skill_id}
                      className="flex items-center justify-between rounded-lg border border-[#174B3A] bg-[#E3EDE6] px-3.5 py-2 text-xs font-semibold text-[#20352C] dark:border-[#52452B] dark:bg-[#342C1C] dark:text-[#EBD6A5]"
                    >
                      <span className="truncate">{s.skill_name}</span>
                      <span className="tabular-nums">
                        {s.student_score_pct !== null ? `${s.student_score_pct.toFixed(0)}%` : 'Not Yet Assessed'}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="rounded-lg bg-surface-muted p-3 text-xs text-content-muted">
                    No weak gaps detected yet — take the QA assessment to analyze skill gaps.
                  </p>
                )}
                {(data.unassessed_priorities?.length ?? 0) > 0 && (
                  <p className="pt-1 text-[11px] text-content-muted">
                    {data.unassessed_priorities!.length} priority skill{data.unassessed_priorities!.length > 1 ? 's' : ''} pending assessment evidence —{' '}
                    <Link to="/skill-gap" className="font-semibold text-accent-text hover:underline">
                      view separately
                    </Link>
                    .
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card">
              <div>
                <h2 className="text-sm font-bold text-content-primary">Assessment Status</h2>
                <p className="mt-1 text-xs text-content-muted">
                  {data.latest_assessment_date
                    ? `Latest attempt completed ${new Date(data.latest_assessment_date).toLocaleDateString()}`
                    : 'Ready to start your baseline QA assessment'}
                </p>
                <div className="mt-3">
                  <ProgressBar value={data.overall_skill_coverage_pct} ariaLabel="Assessment coverage" />
                </div>
                <div className="mt-4 rounded-lg border border-border-subtle bg-surface-secondary p-3">
                  <p className="text-[11px] font-medium text-content-muted">Recommended next focus</p>
                  <p className="mt-0.5 text-sm font-bold text-content-primary">{data.recommended_next_focus}</p>
                </div>
              </div>
              <Button fullWidth className="mt-4" onClick={() => navigate('/assessment')}>
                Start Assessment
              </Button>
            </div>
          </div>

          {/* Roadmap Preview & Recent Activity */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card lg:col-span-7">
              <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                <h2 className="flex items-center gap-2 text-sm font-bold text-content-primary">
                  <Map className="h-4 w-4 text-accent-text" /> Learning Roadmap Preview
                </h2>
                <Link to="/roadmap" className="text-xs font-semibold text-accent-text hover:underline">
                  Full Roadmap →
                </Link>
              </div>
              {data.roadmap_preview.length > 0 ? (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {data.roadmap_preview.map((stage) => {
                    const isDone = stage.progress_status === 'completed'
                    const isProgress = stage.progress_status === 'in_progress'
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => navigate('/roadmap')}
                        className="flex flex-col items-center rounded-lg border border-border-subtle bg-surface-secondary p-3 text-center transition hover:border-border-strong"
                      >
                        <span
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${
                            isDone
                              ? 'bg-[#E3EDE6] text-[#174B3A] dark:bg-[#21372E] dark:text-[#C7DDD0]'
                              : isProgress
                                ? 'bg-accent-wash text-accent-text'
                                : 'bg-surface-muted text-content-muted'
                          }`}
                        >
                          {isDone ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : isProgress ? (
                            <Clock className="h-4 w-4" />
                          ) : (
                            <Lock className="h-4 w-4" />
                          )}
                        </span>
                        <span className="mt-2 line-clamp-2 text-xs font-semibold text-content-primary">
                          {stage.skill_name}
                        </span>
                        <span className="mt-0.5 text-[11px] font-medium text-accent-text">
                          {isDone ? 'Completed' : isProgress ? 'In progress' : 'Upcoming'}
                        </span>
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div className="mt-4 rounded-lg bg-surface-muted p-4 text-xs text-content-secondary">
                  Your personalized roadmap will populate automatically after you start or complete a QA assessment.
                </div>
              )}
            </div>

            <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card lg:col-span-5">
              <h2 className="flex items-center gap-2 border-b border-border-subtle pb-3 text-sm font-bold text-content-primary">
                <Clock className="h-4 w-4 text-accent-text" /> Recent Activities
              </h2>
              <ul className="mt-3.5 space-y-2.5 text-xs">
                {data.recent_activities.length > 0 ? (
                  data.recent_activities.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-content-secondary">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                      <span className="flex-1">{item.title}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-content-muted">No recorded activities yet.</li>
                )}
              </ul>
            </div>
          </div>

          {/* Bottom Row: Recent Assessment Results & Milestones Panel */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card lg:col-span-7">
              <h2 className="flex items-center gap-2 border-b border-border-subtle pb-3 text-sm font-bold text-content-primary">
                <ClipboardCheck className="h-4 w-4 text-accent-text" /> Recent Assessment Results
              </h2>
              <div className="mt-3 space-y-2">
                {data.recent_assessments.length > 0 ? (
                  data.recent_assessments.map((res) => (
                    <button
                      key={res.attempt_id}
                      type="button"
                      onClick={() => navigate(`/assessment/results/${res.attempt_id}`)}
                      className="flex w-full items-center justify-between rounded-lg border border-border-subtle bg-surface-secondary px-4 py-3 text-left transition hover:border-border-strong hover:bg-surface-muted"
                    >
                      <div>
                        <p className="text-xs font-semibold text-content-primary">{res.title}</p>
                        <p className="text-[11px] text-content-muted">
                          {new Date(res.date).toLocaleDateString()}
                          {res.attempt_scope === 'category'
                            ? ' · Category Practice'
                            : res.attempt_scope === 'full'
                              ? ' · Full Assessment'
                              : ''}
                        </p>
                      </div>
                      <span className="tabular-nums text-sm font-bold text-accent-text">
                        {res.overall_score_pct.toFixed(0)}%
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="rounded-lg bg-surface-muted p-4 text-xs text-content-muted">
                    No assessment snapshots yet. Start your first QA Engineer assessment above.
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl bg-[#174B3A] dark:bg-[#174B3A] p-6 text-[#FFFFFF] lg:col-span-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#EBD6A5]">
                  Milestones & Recognition
                </p>
                <h2 className="font-editorial mt-2 text-xl font-semibold leading-snug">
                  Consistent practice builds lasting career readiness.
                </h2>
                <p className="mt-1.5 text-xs text-[#FFFFFF]/85">
                  Earn milestones automatically as you complete assessments and roadmap stages.
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {data.badges.length > 0 ? (
                  data.badges.map((badge) => (
                    <span
                      key={badge}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#E3EDE6] px-2.5 py-1 text-[11px] font-semibold text-[#20352C]"
                    >
                      <Award className="h-3.5 w-3.5" /> {badge}
                    </span>
                  ))
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] font-medium text-[#FFFFFF]">
                    Complete your first assessment to unlock badges
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </StudentShell>
  )
}

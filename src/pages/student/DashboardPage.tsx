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
            <div key={i} className="h-36 animate-pulse rounded-[16px] bg-surface-muted" />
          ))}
        </div>
      ) : error || !data ? (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-6 text-sm text-red-700 dark:border-red-700 dark:bg-red-950/40 dark:text-red-200">
          {error || 'Dashboard data unavailable.'}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top Greeting & CTA (Figma Page 04) */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-content-primary sm:text-3xl">
                  Hey, Future Professional! 👋
                </h1>
                {data.is_sample_user && (
                  <span className="rounded-full bg-[#FFF0C2] px-3 py-1 text-[11px] font-bold text-[#7A5900] dark:bg-[#3D3522] dark:text-[#FFF0C2]">
                    Illustrative Sample Account
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-content-secondary">
                {data.selected_career_role_title
                  ? `Your journey towards becoming a confident ${data.selected_career_role_title} continues.`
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

          {/* 4 KPI Cards (Figma Page 04) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Industry Skill Match"
              value={
                data.industry_skill_match_pct !== null
                  ? `${data.industry_skill_match_pct.toFixed(0)}%`
                  : 'Not Yet Assessed'
              }
              subtitle="Weighted against approved industry skills"
              icon={<Target className="h-5 w-5" />}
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
              icon={<Award className="h-5 w-5" />}
              accent="yellow"
              onClick={() => navigate('/skill-gap')}
            />
            <MetricCard
              title="Learning Progress"
              value={`${data.learning_progress_pct.toFixed(0)}%`}
              subtitle={`${data.completed_activities_count} of ${data.total_activities_count} roadmap activities completed`}
              icon={<BookOpen className="h-5 w-5" />}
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
              icon={<CheckCircle2 className="h-5 w-5" />}
              accent="mint"
              onClick={() => navigate('/reports')}
            />
          </div>

          {/* Main Grid: QA Competency Overview + Overall Skill Donut */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-content-primary">
                  QA Competency Overview
                </h2>
                <Link to="/skill-gap" className="text-xs font-semibold text-[#6542C8] hover:underline dark:text-[#B49BFF]">
                  Detailed Skill Gap →
                </Link>
              </div>

              <div className="mt-5 space-y-4">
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
                    <span className="text-xs font-bold text-content-primary sm:col-span-1 sm:text-right">
                      {cat.student_score_pct !== null ? `${cat.student_score_pct.toFixed(0)}%` : '—'}
                    </span>
                    <div className="sm:col-span-3 sm:flex sm:justify-end">
                      <StatusBadge status={cat.status} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[11px] text-content-muted">
                Skills without assessment evidence show <strong>Not Yet Assessed</strong> (—), never zero.
              </p>
            </div>

            <div className="flex flex-col items-center justify-center rounded-[18px] border border-border-subtle bg-surface p-5 text-center shadow-card lg:col-span-4">
              <h2 className="text-base font-bold text-content-primary">Overall Skill Progress</h2>
              <div className="my-5">
                <DonutProgress value={data.overall_skill_coverage_pct} />
              </div>
              <p className="text-xs text-content-secondary">of QA skill areas covered with evidence</p>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#FFF0C2] px-3.5 py-1.5 text-xs font-bold text-[#7A5900] dark:bg-[#3D3522] dark:text-[#FFF0C2]">
                <Sparkles className="h-3.5 w-3.5" />
                Level up in {data.xp_to_next_level} XP
              </span>
            </div>
          </div>

          {/* Middle 3 Cards: Strongest Skills | Skills Needing Improvement | Assessment Status */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
              <h2 className="flex items-center gap-2 text-sm font-bold text-content-primary">
                <TrendingUp className="h-4 w-4 text-emerald-600" /> Strongest Skills
              </h2>
              <div className="mt-3 space-y-2.5">
                {data.strongest_skills.length > 0 ? (
                  data.strongest_skills.map((s) => (
                    <div
                      key={s.skill_id}
                      className="flex items-center justify-between rounded-xl bg-[#D9F4E8] px-3.5 py-2.5 text-xs font-semibold text-[#175A3E] dark:bg-[#183A31] dark:text-emerald-200"
                    >
                      <span className="truncate">{s.skill_name}</span>
                      <span>{s.student_score_pct?.toFixed(0)}%</span>
                    </div>
                  ))
                ) : (
                  <p className="rounded-xl bg-surface-muted p-3 text-xs text-content-muted">
                    Complete an assessment to reveal your strongest demonstrated skills.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
              <h2 className="text-sm font-bold text-content-primary">📈 Skills Needing Improvement</h2>
              <div className="mt-3 space-y-2.5">
                {data.skills_needing_improvement.length > 0 ? (
                  data.skills_needing_improvement.map((s) => (
                    <div
                      key={s.skill_id}
                      className="flex items-center justify-between rounded-xl bg-[#FFF0C2] px-3.5 py-2.5 text-xs font-semibold text-[#7A5900] dark:bg-[#3D3522] dark:text-[#FFF0C2]"
                    >
                      <span className="truncate">{s.skill_name}</span>
                      <span>
                        {s.student_score_pct !== null ? `${s.student_score_pct.toFixed(0)}%` : 'Not Yet Assessed'}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="rounded-xl bg-surface-muted p-3 text-xs text-content-muted">
                    No weak gaps detected yet — take the QA assessment to analyze skill gaps.
                  </p>
                )}
                {(data.unassessed_priorities?.length ?? 0) > 0 && (
                  <p className="pt-1 text-[11px] text-content-muted">
                    {data.unassessed_priorities!.length} priority skill{data.unassessed_priorities!.length > 1 ? 's' : ''} pending assessment evidence —{' '}
                    <Link to="/skill-gap" className="font-semibold text-[#6542C8] hover:underline dark:text-[#B49BFF]">
                      view separately
                    </Link>
                    .
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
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
                <div className="mt-4 rounded-xl bg-surface-muted p-3">
                  <p className="text-[11px] font-semibold text-content-muted">Recommended next focus</p>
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
            <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-content-primary">🗺️ Learning Roadmap Preview</h2>
                <Link to="/roadmap" className="text-xs font-semibold text-[#6542C8] hover:underline dark:text-[#B49BFF]">
                  Full Roadmap →
                </Link>
              </div>
              {data.roadmap_preview.length > 0 ? (
                <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {data.roadmap_preview.map((stage) => {
                    const isDone = stage.progress_status === 'completed'
                    const isProgress = stage.progress_status === 'in_progress'
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => navigate('/roadmap')}
                        className="flex flex-col items-center rounded-2xl border border-border-subtle bg-surface-muted/40 p-3 text-center transition hover:border-border-strong"
                      >
                        <span
                          className={`inline-flex h-10 w-10 items-center justify-center rounded-full ${
                            isDone
                              ? 'bg-[#D9F4E8] text-[#175A3E]'
                              : isProgress
                                ? 'bg-[#E9DFFF] text-[#6542C8]'
                                : 'bg-surface-muted text-content-muted'
                          }`}
                        >
                          {isDone ? (
                            <CheckCircle2 className="h-5 w-5" />
                          ) : isProgress ? (
                            <Clock className="h-5 w-5" />
                          ) : (
                            <Lock className="h-4 w-4" />
                          )}
                        </span>
                        <span className="mt-2 line-clamp-2 text-xs font-bold text-content-primary">
                          {stage.skill_name}
                        </span>
                        <span className="mt-0.5 text-[11px] font-semibold text-[#6542C8] dark:text-[#B49BFF]">
                          {isDone ? 'Completed' : isProgress ? 'In progress' : 'Upcoming'}
                        </span>
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div className="mt-4 rounded-xl bg-surface-muted p-4 text-xs text-content-secondary">
                  Your personalised roadmap will populate automatically after you start or complete a QA assessment.
                </div>
              )}
            </div>

            <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card lg:col-span-5">
              <h2 className="flex items-center gap-2 text-sm font-bold text-content-primary">
                <Clock className="h-4 w-4 text-[#6542C8] dark:text-[#B49BFF]" /> Recent Activities
              </h2>
              <ul className="mt-3 space-y-2.5 text-xs">
                {data.recent_activities.length > 0 ? (
                  data.recent_activities.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-content-secondary">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#6542C8]" />
                      <span className="flex-1">{item.title}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-content-muted">No recorded activities yet.</li>
                )}
              </ul>
            </div>
          </div>

          {/* Bottom Row: Recent Assessment Results & Gamified Banner */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card lg:col-span-7">
              <h2 className="flex items-center gap-2 text-sm font-bold text-content-primary">
                <ClipboardCheck className="h-4 w-4 text-[#6542C8] dark:text-[#B49BFF]" /> Recent Assessment Results
              </h2>
              <div className="mt-3 space-y-2.5">
                {data.recent_assessments.length > 0 ? (
                  data.recent_assessments.map((res) => (
                    <button
                      key={res.attempt_id}
                      type="button"
                      onClick={() => navigate(`/assessment/results/${res.attempt_id}`)}
                      className="flex w-full items-center justify-between rounded-xl bg-surface-muted px-4 py-3 text-left transition hover:bg-[#E9DFFF]/70 dark:hover:bg-[#2F2957]"
                    >
                      <div>
                        <p className="text-xs font-bold text-content-primary">{res.title}</p>
                        <p className="text-[11px] text-content-muted">
                          {new Date(res.date).toLocaleDateString()}
                          {res.attempt_scope === 'category'
                            ? ' · Category Practice'
                            : res.attempt_scope === 'full'
                              ? ' · Full Assessment'
                              : ''}
                        </p>
                      </div>
                      <span className="text-sm font-extrabold text-[#6542C8] dark:text-[#B49BFF]">
                        {res.overall_score_pct.toFixed(0)}%
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="rounded-xl bg-surface-muted p-4 text-xs text-content-muted">
                    No assessment snapshots yet. Start your first QA Engineer assessment above.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-[18px] bg-gradient-to-br from-[#6542C8] to-[#8C68EB] p-6 text-white shadow-card lg:col-span-5">
              <h2 className="text-lg font-extrabold leading-snug">
                You're getting closer to your career goals! 💜
              </h2>
              <p className="mt-1 text-xs text-[#E9DFFF]">
                One more step towards your Internship Era!
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {data.badges.length > 0 ? (
                  data.badges.map((badge) => (
                    <span
                      key={badge}
                      className="inline-flex items-center gap-1 rounded-full bg-[#FFF0C2] px-3 py-1 text-[11px] font-bold text-[#242344]"
                    >
                      🏅 {badge}
                    </span>
                  ))
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white">
                    Complete your first assessment to unlock badges!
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

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Info,
  Lightbulb,
  MessageSquare,
  Sparkles,
} from 'lucide-react'
import { Button, MetricCard } from '../ui'
import { InterviewFeedbackCard } from './InterviewFeedbackCard'
import type { MockInterviewDetailDTO, MockInterviewOverviewDTO } from '../../types/api'

interface InterviewReportPanelProps {
  session: MockInterviewDetailDTO
  comparison: MockInterviewOverviewDTO['comparison_metrics']
  onStartNew: () => void
}

export function InterviewReportPanel({
  session,
  comparison,
  onStartNew,
}: InterviewReportPanelProps) {
  const navigate = useNavigate()
  const [showMethodology, setShowMethodology] = useState(false)
  const [expandedQuestionId, setExpandedQuestionId] = useState<number | null>(null)

  const report = session.report
  const alignment = session.roadmap_alignment
  if (!report) return null

  return (
    <div className="space-y-6">
      {/* Header banner */}
      <div className="flex flex-col justify-between gap-4 rounded-[20px] border border-border-subtle bg-surface p-5 shadow-card sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#E3EDE6] px-2.5 py-0.5 text-[11px] font-bold text-[#174B3A] dark:bg-[#21372E] dark:text-[#C7DDD0]">
              Interview Completed
            </span>
            <span className="rounded-full bg-[#E3EDE6] px-2.5 py-0.5 text-[11px] font-bold capitalize text-[#174B3A] dark:bg-[#21372E] dark:text-[#83A98C]">
              {session.interview_type} · {session.difficulty}
            </span>
          </div>
          <h2 className="mt-1.5 text-xl font-extrabold text-content-primary">
            Final Report: {session.career_role_title}
          </h2>
          <p className="mt-0.5 text-xs text-content-secondary">
            {report.evaluated_count} question{report.evaluated_count === 1 ? '' : 's'} evaluated ·
            Completed {session.completed_at ? new Date(session.completed_at).toLocaleString() : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => navigate('/roadmap')}>
            Learning Roadmap
          </Button>
          <Button size="sm" leftIcon={<Sparkles className="h-3.5 w-3.5" />} onClick={onStartNew}>
            New Mock Interview
          </Button>
        </div>
      </div>

      {/* 4 Separate Interview KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Overall Interview Score"
          value={session.overall_score !== null ? `${session.overall_score.toFixed(0)} / 100` : '—'}
          subtitle="Weighted across evaluated questions"
          icon={<Award className="h-5 w-5" />}
          accent="lavender"
        />
        <MetricCard
          title="Technical Knowledge"
          value={
            session.technical_score !== null
              ? `${session.technical_score.toFixed(0)} / 100`
              : 'N/A'
          }
          subtitle={
            session.technical_score !== null
              ? 'Accuracy on technical prompts'
              : 'Behavioral-only session'
          }
          icon={<Cpu className="h-5 w-5" />}
          accent="blue"
        />
        <MetricCard
          title="Communication Score"
          value={
            session.communication_score !== null
              ? `${session.communication_score.toFixed(0)} / 100`
              : '—'
          }
          subtitle="60% clarity + 40% structure"
          icon={<MessageSquare className="h-5 w-5" />}
          accent="mint"
        />
        <MetricCard
          title="Problem-Solving Score"
          value={
            session.problem_solving_score !== null
              ? `${session.problem_solving_score.toFixed(0)} / 100`
              : 'N/A'
          }
          subtitle="Examples & analytical depth"
          icon={<Lightbulb className="h-5 w-5" />}
          accent="yellow"
        />
      </div>

      {/* Explicit Metric Separation Strip */}
      <div className="rounded-[18px] border border-border-subtle bg-surface p-4 shadow-card sm:p-5">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E3EDE6] text-[#174B3A] dark:bg-[#21372E] dark:text-[#83A98C]">
              <Info className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-content-primary">
                Separate from Assessment & Resume Metrics
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-content-secondary">
                {report.distinction_note}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <div className="rounded-xl border border-border-subtle bg-surface-muted/60 px-3 py-2 text-xs">
              <span className="block text-[10px] text-content-muted">Career Readiness</span>
              <span className="font-extrabold text-content-primary">
                {comparison.career_readiness_score !== null
                  ? `${comparison.career_readiness_score.toFixed(0)} / 100`
                  : 'N/A'}
              </span>
            </div>
            <div className="rounded-xl border border-border-subtle bg-surface-muted/60 px-3 py-2 text-xs">
              <span className="block text-[10px] text-content-muted">Assessment Match</span>
              <span className="font-extrabold text-content-primary">
                {comparison.industry_skill_match_pct !== null
                  ? `${comparison.industry_skill_match_pct.toFixed(0)}%`
                  : 'N/A'}
              </span>
            </div>
            {comparison.resume_skills_match_pct !== null && (
              <div className="rounded-xl border border-border-subtle bg-surface-muted/60 px-3 py-2 text-xs">
                <span className="block text-[10px] text-content-muted">Resume Match</span>
                <span className="font-extrabold text-content-primary">
                  {comparison.resume_skills_match_pct.toFixed(0)}%
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-3 border-t border-border-subtle pt-3">
          <button
            type="button"
            onClick={() => setShowMethodology((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#174B3A] hover:underline dark:text-[#83A98C]"
            aria-expanded={showMethodology}
          >
            {showMethodology ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" /> Hide scoring methodology
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" /> How is the final score calculated?
              </>
            )}
          </button>
          {showMethodology && (
            <dl className="mt-3 space-y-2 rounded-xl bg-surface-muted/50 p-3.5 text-xs">
              <div>
                <dt className="font-bold text-content-primary">Overall Interview Performance</dt>
                <dd className="text-content-secondary">{report.scoring_methodology.overall_formula}</dd>
              </div>
              <div>
                <dt className="font-bold text-content-primary">Technical Knowledge Score</dt>
                <dd className="text-content-secondary">{report.scoring_methodology.technical_formula}</dd>
              </div>
              <div>
                <dt className="font-bold text-content-primary">Communication Score</dt>
                <dd className="text-content-secondary">{report.scoring_methodology.communication_formula}</dd>
              </div>
              <div>
                <dt className="font-bold text-content-primary">Problem-Solving Score</dt>
                <dd className="text-content-secondary">{report.scoring_methodology.problem_solving_formula}</dd>
              </div>
              <div>
                <dt className="font-bold text-content-primary">Per-Question Rubric (Technical / Behavioral)</dt>
                <dd className="text-content-secondary">
                  Technical: {report.scoring_methodology.question_rubric_technical}
                  <br />
                  Behavioral: {report.scoring_methodology.question_rubric_behavioral}
                </dd>
              </div>
            </dl>
          )}
        </div>
      </div>

      {/* Executive Summary */}
      <section className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
        <h3 className="text-sm font-extrabold text-content-primary">Executive Performance Summary</h3>
        <p className="mt-2 text-sm leading-relaxed text-content-secondary">
          {report.executive_summary}
        </p>
      </section>

      {/* Strengths & Improvement Areas */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-content-primary">
            <CheckCircle2 className="h-4 w-4 text-[#1E4637] dark:text-[#C7DDD0]" /> Key Strengths
          </h3>
          <ul className="mt-3 space-y-2 text-xs">
            {report.key_strengths.map((s, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 rounded-xl bg-[#E3EDE6]/55 px-3 py-2 text-[#174B3A] dark:bg-[#21372E]/70 dark:text-[#C7DDD0]"
              >
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#174B3A] dark:bg-[#83A98C]" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-content-primary">
            <AlertTriangle className="h-4 w-4 text-amber-600" /> Areas Requiring Improvement
          </h3>
          <ul className="mt-3 space-y-2 text-xs">
            {report.areas_requiring_improvement.map((s, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 rounded-xl bg-[#E3EDE6]/70 px-3 py-2 text-[#20352C] dark:bg-[#342C1C]/80 dark:text-[#EBD6A5]"
              >
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Skills Demonstrated vs Needing Development */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
          <h3 className="text-sm font-extrabold text-content-primary">Skills Demonstrated</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {report.skills_demonstrated.length > 0 ? (
              report.skills_demonstrated.map((sk) => (
                <span
                  key={sk.skill_id}
                  className="rounded-full bg-[#E3EDE6] px-3 py-1 text-xs font-bold text-[#174B3A] dark:bg-[#21372E] dark:text-[#C7DDD0]"
                >
                  {sk.skill_name} ({sk.average_score_pct.toFixed(0)}%)
                </span>
              ))
            ) : (
              <span className="text-xs text-content-muted">
                Continue practicing to build stronger demonstrated scores (≥75%).
              </span>
            )}
          </div>
        </section>

        <section className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
          <h3 className="text-sm font-extrabold text-content-primary">
            Skills Needing Further Development
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {report.skills_needing_development.length > 0 ? (
              report.skills_needing_development.map((sk) => (
                <span
                  key={sk.skill_id}
                  className="rounded-full bg-[#E3EDE6] px-3 py-1 text-xs font-bold text-[#20352C] dark:bg-[#342C1C] dark:text-[#EBD6A5]"
                >
                  {sk.skill_name} ({sk.average_score_pct.toFixed(0)}%)
                </span>
              ))
            ) : (
              <span className="text-xs text-content-muted">
                No weak role skills flagged in this session.
              </span>
            )}
          </div>
        </section>
      </div>

      {/* Practice Topics & Next Steps */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
          <h3 className="text-sm font-extrabold text-content-primary">Recommended Practice Topics</h3>
          <ul className="mt-3 space-y-1.5 text-xs text-content-secondary">
            {report.recommended_practice_topics.map((t, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#174B3A]" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
          <h3 className="text-sm font-extrabold text-content-primary">Actionable Next Steps</h3>
          <ul className="mt-3 space-y-1.5 text-xs text-content-secondary">
            {report.actionable_next_steps.map((t, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#174B3A]" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Non-destructive Roadmap Alignment */}
      {alignment && alignment.items.length > 0 && (
        <section className="space-y-3 rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-extrabold text-content-primary">
                Personalized Career Roadmap Connections
              </h3>
              <p className="mt-0.5 text-xs text-content-secondary">
                {alignment.non_destructive_note}
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              className="shrink-0 whitespace-nowrap"
              onClick={() => navigate('/roadmap')}
            >
              Open Roadmap
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {alignment.items.map((item) => (
              <div
                key={item.skill_id}
                className="flex flex-col justify-between rounded-xl border border-border-subtle bg-surface-muted/30 p-3.5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-content-primary">
                      {item.skill_name}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.interview_status === 'demonstrated'
                          ? 'bg-[#E3EDE6] text-[#174B3A] dark:bg-[#21372E] dark:text-[#C7DDD0]'
                          : item.interview_status === 'developing'
                            ? 'bg-[#E3EDE6]/60 text-[#1E4637] dark:bg-[#21372E] dark:text-[#EBD6A5]'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                      }`}
                    >
                      {item.interview_status.replace('_', ' ')} ({item.interview_score_pct.toFixed(0)}%)
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-content-secondary">{item.guidance}</p>
                </div>
                {item.roadmap_activity_id && (
                  <button
                    type="button"
                    onClick={() => navigate(`/roadmap?stage=${item.roadmap_activity_id}`)}
                    className="mt-2.5 inline-flex items-center gap-1 self-start text-[11px] font-bold text-[#174B3A] hover:underline dark:text-[#83A98C]"
                  >
                    Go to Stage {item.roadmap_stage_order} <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Individual Question-by-Question Review Accordion */}
      <section className="space-y-3 rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
        <h3 className="text-sm font-extrabold text-content-primary">
          Individual Question Scores & Review
        </h3>
        <div className="space-y-2.5">
          {session.questions
            .filter((q) => q.answer_status === 'evaluated')
            .map((q) => {
              const isOpen = expandedQuestionId === q.id
              return (
                <div
                  key={q.id}
                  className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-muted/20"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedQuestionId(isOpen ? null : q.id)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-surface-muted/50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold text-[#174B3A] dark:text-[#83A98C]">
                          Q{q.question_order}
                        </span>
                        {q.is_follow_up && (
                          <span className="rounded-full bg-[#E3EDE6]/60 px-2 py-0.5 text-[10px] font-bold text-[#1E4637] dark:bg-[#21372E] dark:text-[#EBD6A5]">
                            Follow-Up
                          </span>
                        )}
                        <span className="text-[11px] font-semibold text-content-muted">
                          {q.competency_focus}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs font-bold text-content-primary">
                        {q.question_text}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-full bg-[#E3EDE6] px-2.5 py-0.5 text-xs font-extrabold text-[#20352C] dark:bg-[#21372E] dark:text-[#83A98C]">
                        {(q.question_score ?? 0).toFixed(1)}/10
                      </span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-content-muted" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-content-muted" />
                      )}
                    </div>
                  </button>
                  {isOpen && (
                    <div className="border-t border-border-subtle p-4">
                      <InterviewFeedbackCard question={q} />
                    </div>
                  )}
                </div>
              )
            })}
        </div>
      </section>
    </div>
  )
}

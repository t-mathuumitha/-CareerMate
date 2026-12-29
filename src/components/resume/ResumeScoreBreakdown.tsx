import { useState } from 'react'
import { Award, ChevronDown, ChevronUp, Info, Target, FileCheck2 } from 'lucide-react'
import { MetricCard, ProgressBar } from '../ui'
import type { ResumeComparisonMetricsDTO, ResumeScoreBreakdownDTO } from '../../types/api'

interface ResumeScoreBreakdownProps {
  breakdown: ResumeScoreBreakdownDTO
  comparison: ResumeComparisonMetricsDTO
}

export function ResumeScoreBreakdown({ breakdown, comparison }: ResumeScoreBreakdownProps) {
  const [showFormulas, setShowFormulas] = useState(false)

  const subScores = [
    {
      label: 'Section Completeness',
      value: breakdown.section_completeness_score,
      tone: 'purple' as const,
      weight: '35%',
    },
    {
      label: 'Projects & Experience Depth',
      value: breakdown.project_experience_score,
      tone: 'blue' as const,
      weight: '25%',
    },
    {
      label: 'Grammar & Clarity',
      value: breakdown.grammar_clarity_score,
      tone: 'mint' as const,
      weight: '20%',
    },
    {
      label: 'Structure & Formatting',
      value: breakdown.structure_formatting_score,
      tone: 'secondary' as const,
      weight: '20%',
    },
  ]

  return (
    <div className="space-y-4">
      {/* 3 Separate Resume KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          title="Overall Resume Quality"
          value={`${breakdown.overall_quality_score.toFixed(0)} / 100`}
          subtitle="Structure, clarity, sections & depth"
          icon={<FileCheck2 className="h-5 w-5" />}
          accent="lavender"
        />
        <MetricCard
          title="Career Relevance Score"
          value={`${breakdown.career_relevance_score.toFixed(0)} / 100`}
          subtitle={`Alignment to ${comparison.career_role_title}`}
          icon={<Target className="h-5 w-5" />}
          accent="blue"
        />
        <MetricCard
          title="Resume Skills Match"
          value={`${breakdown.skills_match_pct.toFixed(0)}%`}
          subtitle="Weighted role skills shown on CV"
          icon={<Award className="h-5 w-5" />}
          accent="mint"
        />
      </div>

      {/* Explicit Separation Strip vs CareerMate Assessment Metrics */}
      <div className="rounded-[18px] border border-border-subtle bg-surface p-4 shadow-card sm:p-5">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E9DFFF] text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]">
              <Info className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-content-primary">
                Separate from Assessment-Based CareerMate Metrics
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-content-secondary">
                {breakdown.distinction_note}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <div className="rounded-xl border border-border-subtle bg-surface-muted/60 px-3.5 py-2 text-xs">
              <span className="block text-[11px] text-content-muted">Career Readiness Score</span>
              <span className="font-extrabold text-content-primary">
                {comparison.career_readiness_score !== null
                  ? `${comparison.career_readiness_score.toFixed(0)} / 100`
                  : 'Not Assessed'}
              </span>
            </div>
            <div className="rounded-xl border border-border-subtle bg-surface-muted/60 px-3.5 py-2 text-xs">
              <span className="block text-[11px] text-content-muted">Assessment Skill Match</span>
              <span className="font-extrabold text-content-primary">
                {comparison.industry_skill_match_pct !== null
                  ? `${comparison.industry_skill_match_pct.toFixed(0)}%`
                  : 'Not Assessed'}
              </span>
            </div>
          </div>
        </div>

        {/* Sub-score Breakdown Bars */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {subScores.map((item) => (
            <div key={item.label} className="space-y-1.5 rounded-xl bg-surface-muted/40 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-content-primary">
                  {item.label}{' '}
                  <span className="font-normal text-content-muted">({item.weight})</span>
                </span>
                <span className="font-extrabold text-content-primary">{item.value.toFixed(0)}</span>
              </div>
              <ProgressBar value={item.value} tone={item.tone} ariaLabel={item.label} />
            </div>
          ))}
        </div>

        {/* Expandable Formula Transparency */}
        <div className="mt-4 border-t border-border-subtle pt-3">
          <button
            type="button"
            onClick={() => setShowFormulas((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6542C8] hover:underline dark:text-[#B49BFF]"
            aria-expanded={showFormulas}
          >
            {showFormulas ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" /> Hide score calculation formulas
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" /> How are these scores calculated?
              </>
            )}
          </button>

          {showFormulas && (
            <dl className="mt-3 space-y-2 rounded-xl bg-surface-muted/50 p-3.5 text-xs">
              <div>
                <dt className="font-bold text-content-primary">Overall Resume Quality Score</dt>
                <dd className="text-content-secondary">{breakdown.formulas.overall_quality}</dd>
              </div>
              <div>
                <dt className="font-bold text-content-primary">Career Relevance Score</dt>
                <dd className="text-content-secondary">{breakdown.formulas.career_relevance}</dd>
              </div>
              <div>
                <dt className="font-bold text-content-primary">Resume Skills Match Percentage</dt>
                <dd className="text-content-secondary">{breakdown.formulas.skills_match}</dd>
              </div>
            </dl>
          )}
        </div>
      </div>
    </div>
  )
}

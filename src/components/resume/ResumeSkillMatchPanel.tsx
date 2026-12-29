import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, AlertTriangle, HelpCircle, XCircle } from 'lucide-react'
import type {
  ResumeSkillMatchItemDTO,
  ResumeSkillMatchStatus,
  ResumeSkillMatchingDTO,
} from '../../types/api'

interface ResumeSkillMatchPanelProps {
  skillMatching: ResumeSkillMatchingDTO
  careerRoleTitle: string
}

type MatchFilter = 'all' | ResumeSkillMatchStatus

function getStatusMeta(status: ResumeSkillMatchStatus) {
  switch (status) {
    case 'matching':
      return {
        label: 'Matching',
        badge: 'bg-[#D9F4E8] text-[#175A3E] dark:bg-[#183A31] dark:text-emerald-200',
        icon: <CheckCircle2 className="h-3.5 w-3.5" />,
      }
    case 'partial':
      return {
        label: 'Partial Match',
        badge: 'bg-[#B9C8FF]/60 text-[#22347A] dark:bg-[#27335C] dark:text-[#CFE0FF]',
        icon: <AlertTriangle className="h-3.5 w-3.5" />,
      }
    case 'needs_evidence':
      return {
        label: 'Needs Evidence',
        badge: 'bg-[#FFF0C2] text-[#7A5900] dark:bg-[#3D3522] dark:text-[#FFF0C2]',
        icon: <HelpCircle className="h-3.5 w-3.5" />,
      }
    default:
      return {
        label: 'Missing on CV',
        badge: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200',
        icon: <XCircle className="h-3.5 w-3.5" />,
      }
  }
}

export function ResumeSkillMatchPanel({
  skillMatching,
  careerRoleTitle,
}: ResumeSkillMatchPanelProps) {
  const navigate = useNavigate()
  const [filter, setFilter] = useState<MatchFilter>('all')

  const allItems = useMemo<ResumeSkillMatchItemDTO[]>(
    () => [
      ...skillMatching.missing,
      ...skillMatching.needs_evidence,
      ...skillMatching.partial,
      ...skillMatching.matching,
    ],
    [skillMatching],
  )

  const filtered = useMemo(
    () => (filter === 'all' ? allItems : allItems.filter((item) => item.match_status === filter)),
    [allItems, filter],
  )

  const tabs: Array<{ key: MatchFilter; label: string; count: number }> = [
    { key: 'all', label: 'All Skills', count: skillMatching.total_role_skills },
    { key: 'missing', label: 'Missing', count: skillMatching.missing_count },
    { key: 'needs_evidence', label: 'Needs Evidence', count: skillMatching.needs_evidence_count },
    { key: 'partial', label: 'Partial', count: skillMatching.partial_count },
    { key: 'matching', label: 'Matching', count: skillMatching.matched_count },
  ]

  return (
    <div className="space-y-4">
      {/* Filter Header */}
      <div className="flex flex-col justify-between gap-3 rounded-[18px] border border-border-subtle bg-surface p-4 shadow-card sm:flex-row sm:items-center">
        <div>
          <h3 className="text-sm font-extrabold text-content-primary">
            Career-Specific Skill Matching · {careerRoleTitle}
          </h3>
          <p className="mt-0.5 text-xs text-content-secondary">
            Compared against approved industry requirements, synonyms, and your assessment status.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter matched skills">
          {tabs.map((tab) => {
            const active = filter === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.key)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-[#6542C8] text-white shadow-sm'
                    : 'border border-border-subtle bg-surface-muted/40 text-content-secondary hover:border-border-strong'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            )
          })}
        </div>
      </div>

      {/* Skills List */}
      {filtered.length === 0 ? (
        <div className="rounded-[18px] border border-border-subtle bg-surface p-8 text-center text-xs text-content-muted shadow-card">
          No skills fall into this category for the current resume.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((item) => {
            const meta = getStatusMeta(item.match_status)
            return (
              <article
                key={item.skill_id}
                className="flex flex-col justify-between rounded-[18px] border border-border-subtle bg-surface p-4 shadow-card"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-extrabold text-content-primary">
                        {item.skill_name}
                      </h4>
                      <p className="text-[11px] text-content-muted">
                        {item.category_name} · Industry weight: {item.industry_weight}%
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.badge}`}
                    >
                      {meta.icon}
                      {meta.label}
                    </span>
                  </div>

                  {item.evidence_excerpt && (
                    <blockquote className="mt-3 rounded-xl border-l-2 border-[#6542C8] bg-surface-muted/60 px-3 py-2 text-[11px] italic text-content-secondary">
                      “{item.evidence_excerpt}”
                    </blockquote>
                  )}

                  <p className="mt-3 text-xs leading-relaxed text-content-secondary">
                    <span className="font-bold text-content-primary">Why it matters: </span>
                    {item.why_it_matters}
                  </p>

                  <p className="mt-2 text-xs leading-relaxed text-content-secondary">
                    <span className="font-bold text-content-primary">Next step: </span>
                    {item.recommended_action}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3 text-[11px]">
                  <span className="font-semibold text-content-muted">
                    Assessment:{' '}
                    <span className="text-content-primary">
                      {item.assessment_score_pct !== null
                        ? `${item.assessment_score_pct.toFixed(0)}%`
                        : 'Not yet assessed'}
                    </span>
                  </span>

                  {item.roadmap_activity_id ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/roadmap?stage=${item.roadmap_activity_id}`)}
                      className="inline-flex items-center gap-1 font-bold text-[#6542C8] hover:underline dark:text-[#B49BFF]"
                    >
                      View Stage {item.roadmap_stage_order}
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  ) : item.primary_resource_title ? (
                    <button
                      type="button"
                      onClick={() => navigate('/resources')}
                      className="inline-flex items-center gap-1 font-bold text-[#6542C8] hover:underline dark:text-[#B49BFF]"
                    >
                      Explore Resources
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

import { AlertCircle, CheckCircle2, FileEdit, Lightbulb, Sparkles } from 'lucide-react'
import { ProgressBar } from '../ui'
import type { ResumeAnalysisDTO } from '../../types/api'

interface ResumeSuggestionsPanelProps {
  analysis: ResumeAnalysisDTO
}

function getSectionStatusBadge(status: string) {
  if (status === 'strong') {
    return 'bg-[#E3EDE6] text-[#174B3A] dark:bg-[#21372E] dark:text-[#C7DDD0]'
  }
  if (status === 'adequate') {
    return 'bg-[#E3EDE6]/60 text-[#1E4637] dark:bg-[#21372E] dark:text-[#EBD6A5]'
  }
  if (status === 'needs_improvement') {
    return 'bg-[#E3EDE6] text-[#20352C] dark:bg-[#342C1C] dark:text-[#EBD6A5]'
  }
  return 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
}

function getPriorityBadge(priority: 'high' | 'medium' | 'low') {
  if (priority === 'high') {
    return 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
  }
  if (priority === 'medium') {
    return 'bg-[#E3EDE6] text-[#20352C] dark:bg-[#342C1C] dark:text-[#EBD6A5]'
  }
  return 'bg-surface-muted text-content-secondary'
}

export function ResumeSuggestionsPanel({ analysis }: ResumeSuggestionsPanelProps) {
  return (
    <div className="space-y-6">
      {/* Grounded Rewrite Suggestions */}
      <section className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-content-primary">
              <FileEdit className="h-4 w-4 text-[#174B3A] dark:text-[#83A98C]" />
              Grounded Rewrite Examples
            </h3>
            <p className="mt-0.5 text-xs text-content-secondary">
              Improved wording built strictly from facts already in your resume — no fabricated metrics, roles, or qualifications.
            </p>
          </div>
        </div>

        {analysis.rewrite_suggestions.length === 0 ? (
          <p className="mt-3 rounded-xl bg-surface-muted/50 p-4 text-xs text-content-muted">
            No specific sentence rewrites were flagged for this resume.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {analysis.rewrite_suggestions.map((rw, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-border-subtle bg-surface-muted/30 p-4"
              >
                <span className="rounded-full bg-[#E3EDE6] px-2.5 py-0.5 text-[11px] font-bold text-[#174B3A] dark:bg-[#21372E] dark:text-[#83A98C]">
                  {rw.section}
                </span>
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-border-subtle bg-surface p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-content-muted">
                      Original Excerpt
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-content-secondary">
                      {rw.original_excerpt}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#174B3A]/30 bg-[#E3EDE6]/35 p-3 dark:border-[#3B574B]/40 dark:bg-[#21372E]/45">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#174B3A] dark:text-[#83A98C]">
                      Suggested Rewrite
                    </p>
                    <p className="mt-1 text-xs font-medium leading-relaxed text-content-primary">
                      {rw.suggested_rewrite}
                    </p>
                  </div>
                </div>
                {rw.reason && (
                  <p className="mt-2.5 text-xs text-content-secondary">
                    <span className="font-bold text-content-primary">Why it helps: </span>
                    {rw.reason}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Actionable Recommendations */}
      <section className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-content-primary">
          <Lightbulb className="h-4 w-4 text-[#174B3A] dark:text-[#83A98C]" />
          Actionable Recommendations ({analysis.recommendations.length})
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {analysis.recommendations.map((rec, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-border-subtle bg-surface-muted/30 p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#174B3A] dark:text-[#83A98C]">
                  {rec.category}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${getPriorityBadge(rec.priority)}`}
                >
                  {rec.priority}
                </span>
              </div>
              <p className="mt-1.5 text-xs font-extrabold text-content-primary">{rec.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-content-secondary">{rec.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 8-Section Evaluation */}
      <section className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
        <h3 className="text-sm font-extrabold text-content-primary">
          Section-by-Section Quality Review
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {analysis.sections.map((sec) => (
            <div
              key={sec.section_key}
              className="rounded-xl border border-border-subtle bg-surface-muted/30 p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-extrabold text-content-primary">
                  {sec.section_title}
                </h4>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${getSectionStatusBadge(sec.status)}`}
                >
                  {sec.status.replace('_', ' ')}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1">
                  <ProgressBar
                    value={sec.score}
                    tone={sec.score >= 80 ? 'mint' : sec.score >= 60 ? 'blue' : 'secondary'}
                    ariaLabel={sec.section_title}
                  />
                </div>
                <span className="w-8 text-right text-xs font-extrabold text-content-primary">
                  {sec.score.toFixed(0)}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-content-secondary">{sec.summary}</p>
              {sec.issues.length > 0 && (
                <ul className="mt-2 space-y-1 text-[11px] text-content-secondary">
                  {sec.issues.map((issue, iIdx) => (
                    <li key={iIdx} className="flex items-start gap-1.5">
                      <AlertCircle className="mt-0.5 h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400" />
                      <span>{issue}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Missing Keywords & Grammar/Clarity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-content-primary">
            <Sparkles className="h-4 w-4 text-[#174B3A] dark:text-[#83A98C]" />
            Missing Role Keywords
          </h3>
          {analysis.missing_keywords.length === 0 ? (
            <p className="mt-3 text-xs text-content-muted">No major keyword gaps flagged.</p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {analysis.missing_keywords.map((kw, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-border-subtle bg-surface-muted/30 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-content-primary">{kw.keyword}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${getPriorityBadge(kw.importance)}`}
                    >
                      {kw.importance}
                    </span>
                  </div>
                  <p className="mt-1 text-content-secondary">{kw.why_it_matters}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-content-primary">Grammar & Clarity Review</h3>
            <span className="rounded-full bg-[#E3EDE6] px-2.5 py-0.5 text-xs font-extrabold text-[#174B3A] dark:bg-[#21372E] dark:text-[#C7DDD0]">
              {analysis.grammar_clarity.score.toFixed(0)} / 100
            </span>
          </div>
          {analysis.grammar_clarity.tone_assessment && (
            <p className="mt-2.5 text-xs leading-relaxed text-content-secondary">
              {analysis.grammar_clarity.tone_assessment}
            </p>
          )}
          {analysis.grammar_clarity.issues.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-bold text-content-primary">Specific Issues Found</p>
              <ul className="mt-1.5 space-y-1.5 text-xs text-content-secondary">
                {analysis.grammar_clarity.issues.map((issue, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>{issue}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {analysis.grammar_clarity.clarity_tips.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-bold text-content-primary">Clarity Tips</p>
              <ul className="mt-1.5 space-y-1.5 text-xs text-content-secondary">
                {analysis.grammar_clarity.clarity_tips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1E4637] dark:text-[#C7DDD0]" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

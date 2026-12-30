import { AlertCircle, CheckCircle2, Info, Lightbulb, Sparkles } from 'lucide-react'
import { ProgressBar } from '../ui'
import type { MockInterviewQuestionDTO } from '../../types/api'

interface InterviewFeedbackCardProps {
  question: MockInterviewQuestionDTO
  showAnswerVerbatim?: boolean
}

export function InterviewFeedbackCard({
  question,
  showAnswerVerbatim = true,
}: InterviewFeedbackCardProps) {
  const scores = question.criterion_scores
  const fb = question.feedback
  if (!scores || !fb || question.question_score === null) return null

  const criteriaRows: Array<{ label: string; value: number }> = [
    { label: 'Relevance to Question', value: scores.relevance },
    ...(question.question_type === 'technical' && scores.technical_accuracy !== null
      ? [{ label: 'Technical Accuracy', value: scores.technical_accuracy }]
      : []),
    { label: 'Depth of Understanding', value: scores.depth },
    { label: 'Clarity & Communication', value: scores.clarity_communication },
    {
      label: question.question_type === 'behavioral' ? 'Structure (STAR)' : 'Structure & Organization',
      value: scores.structure,
    },
    ...(scores.practical_examples !== null
      ? [{ label: 'Practical Examples & Problem-Solving', value: scores.practical_examples }]
      : []),
  ]

  const scoreTone =
    question.question_score >= 7.5
      ? 'bg-[#E3EDE6] text-[#174B3A] dark:bg-[#21372E] dark:text-[#C7DDD0]'
      : question.question_score >= 5.5
        ? 'bg-[#E3EDE6] text-[#20352C] dark:bg-[#342C1C] dark:text-[#EBD6A5]'
        : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'

  return (
    <div className="space-y-4 rounded-[20px] border border-border-subtle bg-surface p-5 shadow-card">
      {/* Header score */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[#174B3A] dark:text-[#83A98C]">
            AI Evaluation · {question.question_type === 'technical' ? 'Technical' : 'Behavioral'} Question
          </p>
          <h3 className="mt-0.5 text-base font-extrabold text-content-primary">
            {question.competency_focus}
          </h3>
        </div>
        <span className={`rounded-full px-4 py-1.5 text-sm font-extrabold ${scoreTone}`}>
          {question.question_score.toFixed(1)} / 10
        </span>
      </div>

      {/* Submitted answer review */}
      {showAnswerVerbatim && question.student_answer && (
        <div className="rounded-xl border border-border-subtle bg-surface-muted/40 p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-content-muted">
            Your Submitted Answer
          </p>
          <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-content-primary">
            {question.student_answer}
          </p>
        </div>
      )}

      {/* Technical vs Communication distinction note */}
      {fb.technical_vs_communication_note && (
        <div className="flex items-start gap-2.5 rounded-xl bg-[#E3EDE6]/55 p-3 text-xs text-[#20352C] dark:bg-[#21372E]/60 dark:text-[#EBD6A5]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#174B3A] dark:text-[#83A98C]" />
          <div>
            <span className="font-bold">Technical Accuracy vs Communication: </span>
            {fb.technical_vs_communication_note}
          </div>
        </div>
      )}

      {/* Rubric criterion bars (0-10 scaled to %) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {criteriaRows.map((row) => (
          <div key={row.label} className="space-y-1 rounded-xl bg-surface-muted/35 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-content-primary">{row.label}</span>
              <span className="font-extrabold text-content-primary">
                {row.value.toFixed(1)} / 10
              </span>
            </div>
            <ProgressBar
              value={row.value * 10}
              tone={row.value >= 7.5 ? 'mint' : row.value >= 5.5 ? 'blue' : 'secondary'}
              ariaLabel={row.label}
            />
          </div>
        ))}
      </div>

      {/* What went well / Missing or incorrect */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-[#C2D6C8] bg-[#E3EDE6]/45 p-3.5 dark:border-[#345447] dark:bg-[#21372E]/55">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#174B3A] dark:text-[#C7DDD0]">
            <CheckCircle2 className="h-3.5 w-3.5" /> What You Did Well
          </p>
          <ul className="mt-2 space-y-1.5 text-xs text-content-secondary">
            {fb.what_went_well.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#174B3A] dark:bg-[#83A98C]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-amber-200/70 bg-[#E3EDE6]/55 p-3.5 dark:border-amber-700/40 dark:bg-[#342C1C]/65">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#20352C] dark:text-[#EBD6A5]">
            <AlertCircle className="h-3.5 w-3.5" /> What Was Missing or Incorrect
          </p>
          <ul className="mt-2 space-y-1.5 text-xs text-content-secondary">
            {fb.missing_or_incorrect.length > 0 ? (
              fb.missing_or_incorrect.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                  <span>{item}</span>
                </li>
              ))
            ) : (
              <li>No major omissions flagged for this question.</li>
            )}
          </ul>
        </div>
      </div>

      {/* Improvement suggestions */}
      {fb.improvement_suggestions.length > 0 && (
        <div className="rounded-xl border border-border-subtle bg-surface-muted/30 p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-content-primary">
            <Lightbulb className="h-3.5 w-3.5 text-[#174B3A] dark:text-[#83A98C]" />
            Improvement Suggestions
          </p>
          <ul className="mt-2 space-y-1.5 text-xs text-content-secondary">
            {fb.improvement_suggestions.map((tip, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#174B3A]" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Grounded educational example answer */}
      {fb.example_stronger_answer && (
        <div className="rounded-xl border border-[#174B3A]/25 bg-[#E3EDE6]/30 p-4 dark:border-[#3B574B]/35 dark:bg-[#21372E]/40">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#174B3A] dark:text-[#83A98C]">
            <Sparkles className="h-3.5 w-3.5" />
            Example of a Stronger Answer (Educational Guide)
          </p>
          <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-content-primary">
            {fb.example_stronger_answer}
          </p>
          <p className="mt-2 text-[11px] text-content-muted">
            Note: Adapt bracketed cues with your own real coursework, projects, or experiences — never invent qualifications.
          </p>
        </div>
      )}
    </div>
  )
}

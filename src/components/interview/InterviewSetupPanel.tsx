import { useState } from 'react'
import { Briefcase, CheckCircle2, FileSearch, PlayCircle, Sparkles, Target } from 'lucide-react'
import { Button } from '../ui'
import type {
  MockInterviewDifficulty,
  MockInterviewOverviewDTO,
  MockInterviewType,
} from '../../types/api'

interface InterviewSetupPanelProps {
  overview: MockInterviewOverviewDTO
  starting: boolean
  onStart: (config: {
    career_role_id: number
    interview_type: MockInterviewType
    difficulty: MockInterviewDifficulty
    question_count: 5 | 10 | 15
  }) => Promise<void>
  onResumeInProgress: (sessionId: number) => void
}

const INTERVIEW_TYPES: Array<{
  value: MockInterviewType
  label: string
  description: string
}> = [
  {
    value: 'mixed',
    label: 'Mixed Interview',
    description: 'Balanced ~60% technical & ~40% behavioral questions.',
  },
  {
    value: 'technical',
    label: 'Technical Interview',
    description: 'Role skills, concepts, tools, and problem-solving.',
  },
  {
    value: 'behavioral',
    label: 'Behavioral Interview',
    description: 'Communication, teamwork, STAR scenarios, and reflection.',
  },
]

const DIFFICULTIES: Array<{ value: MockInterviewDifficulty; label: string }> = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
]

const COUNTS: Array<5 | 10 | 15> = [5, 10, 15]

export function InterviewSetupPanel({
  overview,
  starting,
  onStart,
  onResumeInProgress,
}: InterviewSetupPanelProps) {
  const [roleId, setRoleId] = useState<number>(overview.default_career_role_id)
  const [interviewType, setInterviewType] = useState<MockInterviewType>('mixed')
  const [difficulty, setDifficulty] = useState<MockInterviewDifficulty>('intermediate')
  const [questionCount, setQuestionCount] = useState<5 | 10 | 15>(5)

  const signals = overview.personalization_signals
  const inProgress = overview.in_progress_session

  return (
    <div className="space-y-5">
      {/* Resume In-Progress Banner */}
      {inProgress && (
        <div className="flex flex-col justify-between gap-3 rounded-[20px] border-2 border-[#174B3A]/40 bg-[#E3EDE6]/50 p-5 sm:flex-row sm:items-center dark:border-[#3B574B]/50 dark:bg-[#21372E]/60">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#174B3A] dark:text-[#83A98C]">
              Unfinished Interview Found
            </p>
            <h2 className="mt-0.5 text-base font-extrabold text-content-primary">
              {inProgress.career_role_title} ·{' '}
              <span className="capitalize">{inProgress.interview_type}</span> ({inProgress.difficulty})
            </h2>
            <p className="mt-0.5 text-xs text-content-secondary">
              Started {new Date(inProgress.created_at).toLocaleString()} · {inProgress.question_count} core questions
            </p>
          </div>
          <Button
            className="shrink-0 whitespace-nowrap"
            leftIcon={<PlayCircle className="h-4 w-4" />}
            onClick={() => onResumeInProgress(inProgress.id)}
          >
            Continue Interview
          </Button>
        </div>
      )}

      {/* Main Configuration Card */}
      <section className="rounded-[20px] border border-border-subtle bg-surface p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-content-primary">
              Configure Your Mock Interview
            </h2>
            <p className="mt-0.5 text-xs text-content-secondary">
              Typed, realistic one-question-at-a-time practice with adaptive follow-ups and detailed AI feedback.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Form Controls */}
          <div className="space-y-5 lg:col-span-8">
            {/* Career Role */}
            <div>
              <label
                htmlFor="mock-interview-role"
                className="flex items-center gap-1.5 text-xs font-bold text-content-primary"
              >
                <Briefcase className="h-3.5 w-3.5 text-[#174B3A] dark:text-[#83A98C]" />
                Target Career Role
              </label>
              <div className="relative mt-1.5">
                <select
                  id="mock-interview-role"
                  value={roleId}
                  onChange={(e) => setRoleId(Number(e.target.value))}
                  className="w-full appearance-none rounded-xl border border-border-subtle bg-surface py-2.5 pl-3.5 pr-10 text-sm font-semibold text-content-primary focus:border-[#174B3A] focus:outline-none"
                >
                  {overview.available_roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.title}
                      {role.id === overview.default_career_role_id ? ' (Your Career Goal)' : ''}
                    </option>
                  ))}
                </select>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-content-muted"
                >
                  ▾
                </span>
              </div>
            </div>

            {/* Interview Type */}
            <div>
              <p className="text-xs font-bold text-content-primary">Interview Type</p>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {INTERVIEW_TYPES.map((opt) => {
                  const active = interviewType === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setInterviewType(opt.value)}
                      className={`rounded-2xl border p-3.5 text-left transition ${
                        active
                          ? 'border-2 border-[#174B3A] bg-[#E3EDE6]/50 dark:border-[#3B574B] dark:bg-[#21372E]/60'
                          : 'border-border-subtle bg-surface-muted/30 hover:border-border-strong'
                      }`}
                    >
                      <p className="text-xs font-extrabold text-content-primary">{opt.label}</p>
                      <p className="mt-1 text-[11px] leading-snug text-content-secondary">
                        {opt.description}
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Difficulty & Question Count */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold text-content-primary">Difficulty Level</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {DIFFICULTIES.map((opt) => {
                    const active = difficulty === opt.value
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDifficulty(opt.value)}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          active
                            ? 'border-[#174B3A] bg-[#174B3A] text-white'
                            : 'border-border-subtle bg-surface-muted/30 text-content-secondary hover:border-border-strong'
                        }`}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-content-primary">Number of Core Questions</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {COUNTS.map((cnt) => {
                    const active = questionCount === cnt
                    return (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setQuestionCount(cnt)}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          active
                            ? 'border-[#174B3A] bg-[#174B3A] text-white'
                            : 'border-border-subtle bg-surface-muted/30 text-content-secondary hover:border-border-strong'
                        }`}
                      >
                        {cnt} Qs
                      </button>
                    )
                  })}
                </div>
                <p className="mt-1.5 text-[11px] text-content-muted">
                  Plus up to {questionCount <= 5 ? 1 : questionCount <= 10 ? 2 : 3} adaptive follow-up
                  {questionCount <= 5 ? '' : 's'} if an answer needs deeper probing.
                </p>
              </div>
            </div>
          </div>

          {/* Right: Personalization Snapshot */}
          <div className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface-muted/35 p-4 lg:col-span-4">
            <div className="space-y-3">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-content-primary">
                <Target className="h-4 w-4 text-[#174B3A] dark:text-[#83A98C]" />
                Personalization Signals Used
              </p>

              <ul className="space-y-2.5 text-xs">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1E4637] dark:text-[#C7DDD0]" />
                  <span className="text-content-secondary">
                    <strong className="text-content-primary">Career Goal:</strong>{' '}
                    {overview.available_roles.find((r) => r.id === roleId)?.title ||
                      overview.default_career_role_title}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                      signals.has_assessment_evidence ? 'text-[#1E4637] dark:text-[#C7DDD0]' : 'text-content-muted'
                    }`}
                  />
                  <span className="text-content-secondary">
                    <strong className="text-content-primary">Assessment & Skill Gaps:</strong>{' '}
                    {signals.has_assessment_evidence
                      ? `Prioritizing ${signals.priority_gap_count} identified gap skills.`
                      : 'Not yet completed — questions will cover core role skills.'}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <FileSearch
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                      signals.has_resume_analysis ? 'text-[#1E4637] dark:text-[#C7DDD0]' : 'text-content-muted'
                    }`}
                  />
                  <span className="text-content-secondary">
                    <strong className="text-content-primary">Resume Analysis (Optional):</strong>{' '}
                    {signals.has_resume_analysis
                      ? `Using skills & highlights from ${signals.resume_filename || 'your CV'}.`
                      : 'Not uploaded — completely optional and not required.'}
                  </span>
                </li>
              </ul>

              {signals.priority_gap_skills.length > 0 && (
                <div className="pt-1">
                  <p className="text-[11px] font-semibold text-content-muted">
                    Top gap skills targeted:
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {signals.priority_gap_skills.slice(0, 4).map((sk) => (
                      <span
                        key={sk}
                        className="rounded-full bg-[#E3EDE6] px-2.5 py-0.5 text-[10px] font-bold text-[#20352C] dark:bg-[#21372E] dark:text-[#83A98C]"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Button
              fullWidth
              className="mt-5"
              leftIcon={<Sparkles className={`h-4 w-4 ${starting ? 'animate-pulse' : ''}`} />}
              disabled={starting}
              onClick={() =>
                void onStart({
                  career_role_id: roleId,
                  interview_type: interviewType,
                  difficulty,
                  question_count: questionCount,
                })
              }
            >
              {starting ? 'Preparing Questions…' : 'Start Mock Interview'}
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}

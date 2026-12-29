import { Award, BookOpenCheck, CheckCircle2, RotateCcw, TrendingUp } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { ResourceQuizPerformanceDTO } from '../../types/api'

interface ResourceQuizPerformancePanelProps {
  performance: ResourceQuizPerformanceDTO | null
  onRetakeByResourceId: (resourceId: number) => void
}

export function ResourceQuizPerformancePanel({
  performance,
  onRetakeByResourceId,
}: ResourceQuizPerformancePanelProps) {
  if (!performance) return null

  const hasAttempts = performance.total_attempts_count > 0

  return (
    <section
      aria-label="Study Quiz Performance Tracker"
      className="space-y-4 rounded-[20px] border border-border-subtle bg-surface p-5 shadow-card"
    >
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-extrabold text-content-primary">
            Study &amp; Quiz Performance Tracker 📊
          </h2>
          <p className="text-xs text-content-secondary">
            Track what you studied across external resources and verify your understanding with quick post-study quizzes.
          </p>
        </div>
        {performance.resources_mastered_count > 0 && (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#D9F4E8] px-3 py-1 text-xs font-bold text-[#175A3E] dark:bg-[#183A31] dark:text-emerald-200">
            <Award className="h-3.5 w-3.5" />
            {performance.resources_mastered_count} Mastered (≥80%)
          </span>
        )}
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-border-subtle bg-surface-muted p-3.5">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-content-muted">
            <BookOpenCheck className="h-3.5 w-3.5 text-[#6542C8] dark:text-[#B49BFF]" />
            Resources Studied
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-[#6542C8] dark:text-[#B49BFF]">
            {performance.resources_visited_count}{' '}
            <span className="text-xs font-semibold text-content-muted">
              / {performance.total_resources}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-surface-muted p-3.5">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-content-muted">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#175A3E] dark:text-emerald-300" />
            Quizzes Passed
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-[#175A3E] dark:text-emerald-300">
            {performance.quizzes_passed_count}{' '}
            <span className="text-xs font-semibold text-content-muted">
              / {performance.resources_quizzed_count} tried
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-surface-muted p-3.5">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-content-muted">
            <TrendingUp className="h-3.5 w-3.5 text-[#6542C8] dark:text-[#B49BFF]" />
            Avg Best Quiz Score
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-content-primary">
            {performance.average_best_score_pct !== null
              ? `${Math.round(performance.average_best_score_pct)}%`
              : '—'}
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-surface-muted p-3.5">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-content-muted">
            <Award className="h-3.5 w-3.5 text-[#7A5600] dark:text-amber-300" />
            Quiz XP Earned
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-[#7A5600] dark:text-amber-300">
            +{performance.total_quiz_xp}
          </p>
        </div>
      </div>

      {hasAttempts ? (
        <div className="grid grid-cols-1 gap-4 pt-1 lg:grid-cols-2">
          {/* Bar Chart: Best Score % per Resource */}
          <div className="rounded-2xl border border-border-subtle bg-surface-main p-4">
            <p className="mb-3 text-xs font-bold text-content-primary">
              Best Quiz Score by Skill (60% Pass Target)
            </p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={performance.chart_data}
                  margin={{ top: 8, right: 8, left: -20, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(101,66,200,0.12)" />
                  <XAxis
                    dataKey="short_name"
                    tick={{ fontSize: 10, fill: '#6f6d91' }}
                    interval={0}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 10, fill: '#6f6d91' }}
                    unit="%"
                  />
                  <Tooltip
                    formatter={(val) => [`${val}%`, 'Best Score']}
                    labelFormatter={(_label, payload) =>
                      payload?.[0]?.payload?.resource_title ?? ''
                    }
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid rgba(101,66,200,0.2)',
                      fontSize: '12px',
                    }}
                  />
                  <ReferenceLine y={60} stroke="#6542C8" strokeDasharray="4 4" />
                  <Bar dataKey="best_score_pct" radius={[8, 8, 0, 0]} maxBarSize={42}>
                    {performance.chart_data.map((entry) => (
                      <Cell
                        key={`bar-${entry.resource_id}`}
                        fill={
                          entry.best_score_pct >= 80
                            ? '#1E9E6B'
                            : entry.passed
                              ? '#6542C8'
                              : '#D99100'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Quiz Attempt History */}
          <div className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-main p-4">
            <p className="mb-3 text-xs font-bold text-content-primary">
              Recent Quiz Attempts
            </p>
            <div className="max-h-52 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-surface-main text-[10px] font-bold uppercase tracking-wide text-content-muted">
                  <tr>
                    <th className="pb-2 pr-2">Resource</th>
                    <th className="pb-2 pr-2">Score</th>
                    <th className="pb-2 pr-2">Status</th>
                    <th className="pb-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {performance.recent_attempts.slice(0, 6).map((att) => (
                    <tr key={att.id}>
                      <td className="py-2 pr-2">
                        <p className="font-bold text-content-primary">{att.skill_name}</p>
                        <p className="text-[10px] text-content-muted">
                          {new Date(att.submitted_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          · +{att.xp_awarded} XP
                        </p>
                      </td>
                      <td className="py-2 pr-2 font-extrabold text-content-primary">
                        <span>{Math.round(att.score_pct)}%</span>
                        {att.improvement_delta !== null &&
                          att.improvement_delta !== undefined &&
                          att.improvement_delta !== 0 && (
                            <span
                              className={`ml-1 text-[10px] font-bold ${
                                att.improvement_delta > 0
                                  ? 'text-[#175A3E] dark:text-emerald-300'
                                  : 'text-red-600 dark:text-red-300'
                              }`}
                            >
                              {att.improvement_delta > 0 ? '+' : ''}
                              {Math.round(att.improvement_delta)}%
                            </span>
                          )}
                      </td>
                      <td className="py-2 pr-2">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            att.mastery_level === 'mastered'
                              ? 'bg-[#D9F4E8] text-[#175A3E] dark:bg-[#183A31] dark:text-emerald-200'
                              : att.passed
                                ? 'bg-[#E9DFFF] text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]'
                                : 'bg-[#FFF0C2] text-[#7A5600] dark:bg-[#3D3522] dark:text-amber-200'
                          }`}
                        >
                          {att.mastery_level === 'mastered'
                            ? 'Mastered'
                            : att.passed
                              ? 'Passed'
                              : 'Review'}
                        </span>
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => onRetakeByResourceId(att.resource_id)}
                          aria-label={`Retake quiz for ${att.resource_title}`}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-[#6542C8] hover:bg-[#E9DFFF]/60 dark:text-[#D5C7FF] dark:hover:bg-[#2F2957]"
                        >
                          <RotateCcw className="h-3 w-3" /> Retake
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border-strong bg-surface-main p-4 text-center text-xs text-content-secondary">
          Click <span className="font-bold text-content-primary">Visit Resource</span> on any card below to study, then hit{' '}
          <span className="font-bold text-[#6542C8] dark:text-[#D5C7FF]">Take Quiz</span> to verify your understanding and track your score chart here!
        </div>
      )}
    </section>
  )
}

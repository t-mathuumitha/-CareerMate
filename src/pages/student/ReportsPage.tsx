import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Award, CheckCircle2, ClipboardCheck, Download, TrendingUp } from 'lucide-react'
import { StudentShell } from '../../components/layout/StudentShell'
import { Button, MetricCard } from '../../components/ui'
import { useTheme } from '../../contexts/ThemeContext'
import { useToast } from '../../contexts/ToastContext'
import { apiDownload, apiFetch } from '../../services/apiClient'
import type { ReportsSummaryDTO } from '../../types/api'

export function ReportsPage() {
  const navigate = useNavigate()
  const { theme } = useTheme()
  const { showToast } = useToast()

  const [report, setReport] = useState<ReportsSummaryDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState<'pdf' | 'csv' | null>(null)

  useEffect(() => {
    apiFetch<ReportsSummaryDTO>('/reports/summary')
      .then(setReport)
      .catch((err) => showToast(err instanceof Error ? err.message : 'Unable to load reports.', 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  const handleDownload = async (format: 'pdf' | 'csv') => {
    setExporting(format)
    try {
      await apiDownload(
        `/reports/export/${format}`,
        format === 'pdf' ? 'careermate_readiness_report.pdf' : 'careermate_skill_gap_report.csv'
      )
      showToast(`Exported CareerMate ${format.toUpperCase()} report.`, 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed.', 'error')
    } finally {
      setExporting(null)
    }
  }

  const isDark = theme === 'dark'

  if (loading || !report) {
    return (
      <StudentShell>
        <div className="h-72 animate-pulse rounded-[22px] bg-surface-muted" />
      </StudentShell>
    )
  }

  const chartData = report.skill_development_comparison.map((row) => ({
    name: row.category_name.split(' ')[0],
    Previous: row.previous_score_pct,
    Latest: row.latest_score_pct,
    firstAssessed: row.first_assessed,
  }))

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-extrabold text-content-primary sm:text-3xl">
              Progress & Reports 📊
            </h1>
            <p className="mt-1 text-sm text-content-secondary">
              Track how your skills, assessment snapshots, and learning activities have developed over time.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="secondary"
              leftIcon={<Download className="h-4 w-4" />}
              disabled={exporting !== null}
              onClick={() => void handleDownload('csv')}
            >
              {exporting === 'csv' ? 'Exporting...' : 'Export CSV'}
            </Button>
            <Button
              leftIcon={<Download className="h-4 w-4" />}
              disabled={exporting !== null}
              onClick={() => void handleDownload('pdf')}
            >
              {exporting === 'pdf' ? 'Generating PDF...' : 'Export Report (PDF)'}
            </Button>
          </div>
        </div>

        {/* 4 KPI Summary Cards (Figma Page 08) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title="Overall Progress"
            value={`${report.overall_progress_pct.toFixed(0)}%`}
            subtitle="Personalized roadmap completion"
            icon={<TrendingUp className="h-5 w-5" />}
            accent="lavender"
          />
          <MetricCard
            title="Assessments Completed"
            value={report.completed_assessments_count}
            subtitle={
              report.latest_assessment_date
                ? `Latest: ${new Date(report.latest_assessment_date).toLocaleDateString()}`
                : 'No completed attempt yet'
            }
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="mint"
          />
          <MetricCard
            title="Learning Activities"
            value={`${report.completed_activities_count} of ${report.total_activities_count}`}
            subtitle="Self-reported completions"
            icon={<ClipboardCheck className="h-5 w-5" />}
            accent="blue"
          />
          <MetricCard
            title="Total XP"
            value={report.xp_total.toLocaleString()}
            subtitle={`Level ${report.current_level}`}
            icon={<Award className="h-5 w-5" />}
            accent="yellow"
          />
        </div>

        {/* Chart + Historical Assessments (Figma Page 08) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card lg:col-span-7">
            <h2 className="text-sm font-bold text-content-primary">
              Skill Development: Previous vs Latest Assessment
            </h2>
            {chartData.length > 0 ? (
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#322F58' : '#ECE7FA'} />
                    <XAxis dataKey="name" tick={{ fill: isDark ? '#D4D0EC' : '#4E4C73', fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: isDark ? '#D4D0EC' : '#4E4C73', fontSize: 11 }} />
                    <Tooltip
                      formatter={(val, name) =>
                        val === null || val === undefined ? ['Not Yet Assessed', name] : [`${Number(val).toFixed(0)}%`, name]
                      }
                      contentStyle={{
                        backgroundColor: isDark ? '#252346' : '#FFFFFF',
                        borderColor: isDark ? '#4F4985' : '#E9DFFF',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="Previous" fill={isDark ? '#707EC0' : '#B9C8FF'} radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Latest" fill="#6542C8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="mt-4 rounded-xl bg-surface-muted p-6 text-xs text-content-muted">
                Complete at least one QA Engineer assessment to plot previous vs latest skill development.
              </div>
            )}
          </div>

          <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card lg:col-span-5">
            <h2 className="text-sm font-bold text-content-primary">Assessment History</h2>
            <div className="mt-3 space-y-2.5">
              {report.assessment_history.length > 0 ? (
                report.assessment_history.map((item) => (
                  <button
                    key={item.attempt_id}
                    type="button"
                    onClick={() => navigate(`/assessment/results/${item.attempt_id}`)}
                    className="flex w-full items-center justify-between rounded-xl bg-surface-muted px-4 py-3 text-left transition hover:bg-[#E9DFFF]/70 dark:hover:bg-[#2F2957]"
                  >
                    <div>
                      <p className="text-xs font-bold text-content-primary">{item.title}</p>
                      <p className="text-[11px] text-content-muted">
                        {new Date(item.evaluated_at).toLocaleDateString()}
                        {item.attempt_scope === 'category'
                          ? ' · Category Practice'
                          : item.attempt_scope === 'full'
                            ? ' · Full Assessment'
                            : ''}{' '}
                        ·{' '}
                        {typeof item.answered_count === 'number' && item.answered_count < item.total_questions
                          ? `${item.correct_count}/${item.answered_count} answered (${item.total_questions} total)`
                          : `${item.correct_count}/${item.total_questions} correct`}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-[#6542C8] dark:text-[#B49BFF]">
                      {item.overall_score_pct.toFixed(0)}%
                    </span>
                  </button>
                ))
              ) : (
                <p className="text-xs text-content-muted">No completed assessments recorded yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Bottom 3 Cards: Completed Activities | Learning Timeline | Performance Report Summary */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
            <h2 className="text-sm font-bold text-content-primary">✅ Completed Learning Activities</h2>
            <div className="mt-3 space-y-2.5 text-xs">
              {report.completed_learning_activities.length > 0 ? (
                report.completed_learning_activities.map((act, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-xl bg-[#D9F4E8]/60 px-3 py-2 dark:bg-[#183A31]">
                    <span className="font-semibold text-content-primary">{act.title}</span>
                    <span className="text-[11px] font-bold text-[#175A3E] dark:text-emerald-200">
                      {act.xp_reward > 0 ? `+${act.xp_reward} XP` : 'Completed'}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-content-muted">No self-reported learning completions yet.</p>
              )}
            </div>
          </div>

          <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
            <h2 className="text-sm font-bold text-content-primary">🕒 Learning Progress Timeline</h2>
            <ul className="mt-3 space-y-2.5 text-xs">
              {report.timeline_events.length > 0 ? (
                report.timeline_events.map((ev, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#6542C8]" />
                    <div>
                      <p className="font-semibold text-content-primary">{ev.event}</p>
                      <p className="text-[11px] text-content-muted">
                        {new Date(ev.date).toLocaleDateString()}
                      </p>
                    </div>
                  </li>
                ))
              ) : (
                <li className="text-content-muted">No timeline events yet.</li>
              )}
            </ul>
          </div>

          <div className="flex flex-col justify-between rounded-[18px] border border-border-subtle bg-[#E9DFFF]/75 p-5 shadow-card dark:bg-[#2F2957]">
            <div>
              <h2 className="text-sm font-bold text-content-primary">📄 Performance Report Summary</h2>
              <ul className="mt-3 space-y-2 text-xs text-content-secondary">
                {report.performance_highlights.map((hl, idx) => (
                  <li key={idx}>• {hl}</li>
                ))}
              </ul>
            </div>
            <Button fullWidth className="mt-4" onClick={() => void handleDownload('pdf')}>
              Export Report
            </Button>
          </div>
        </div>
      </div>
    </StudentShell>
  )
}

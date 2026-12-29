import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  BookOpen,
  Briefcase,
  ClipboardCheck,
  Cpu,
  UserCheck,
  Users,
} from 'lucide-react'
import { AdminShell } from '../../components/layout/AdminShell'
import { MetricCard, ProgressBar } from '../../components/ui'
import { useTheme } from '../../contexts/ThemeContext'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../services/apiClient'
import type { AdminDashboardDTO } from '../../types/api'

export function AdminDashboardPage() {
  const navigate = useNavigate()
  const { theme } = useTheme()
  const { showToast } = useToast()

  const [data, setData] = useState<AdminDashboardDTO | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiFetch<AdminDashboardDTO>('/admin/dashboard')
      .then(setData)
      .catch((err) => showToast(err instanceof Error ? err.message : 'Unable to load admin dashboard.', 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  const isDark = theme === 'dark'

  if (loading || !data) {
    return (
      <AdminShell>
        <div className="h-72 animate-pulse rounded-[22px] bg-surface-muted" />
      </AdminShell>
    )
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-content-primary sm:text-3xl">
              Admin Dashboard
            </h1>
            <p className="mt-1 text-sm text-content-secondary">
              Overview of students, industry skills, job descriptions, and assessment activity.
            </p>
          </div>
          <span className="rounded-full bg-[#FFF0C2] px-3.5 py-1 text-xs font-bold text-[#7A5900] dark:bg-[#3D3522] dark:text-[#FFF0C2]">
            {data.kpis.job_descriptions_total} Job Descriptions · {data.kpis.pending_extracted_reviews} Pending Reviews
          </span>
        </div>

        {/* 6 KPI Cards (Figma Page 09) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <MetricCard
            title="Total Students"
            value={data.kpis.total_students}
            subtitle="Registered university student accounts"
            icon={<Users className="h-5 w-5" />}
            accent="lavender"
            onClick={() => navigate('/admin/students')}
          />
          <MetricCard
            title="Active Students"
            value={data.kpis.active_students}
            subtitle="Currently enabled accounts"
            icon={<UserCheck className="h-5 w-5" />}
            accent="mint"
            onClick={() => navigate('/admin/students')}
          />
          <MetricCard
            title="Career Roles"
            value={`${data.kpis.career_roles_active} active`}
            subtitle={`${data.kpis.career_roles_planned} planned, not yet implemented`}
            icon={<Briefcase className="h-5 w-5" />}
            accent="blue"
            onClick={() => navigate('/admin/roles')}
          />
          <MetricCard
            title="Industry Skills"
            value={data.kpis.industry_skills_total}
            subtitle={`${data.kpis.industry_skills_approved} approved · ${data.kpis.pending_extracted_reviews} pending review`}
            icon={<Cpu className="h-5 w-5" />}
            accent="yellow"
            onClick={() => navigate('/admin/skill-approval')}
          />
          <MetricCard
            title="Assessment Statistics"
            value={data.kpis.assessment_attempts_total}
            subtitle={`Avg score ${data.kpis.assessment_avg_score_pct}%`}
            icon={<ClipboardCheck className="h-5 w-5" />}
            accent="lavender"
            onClick={() => navigate('/admin/assessments')}
          />
          <MetricCard
            title="Learning Resources"
            value={data.kpis.learning_resources_total}
            subtitle={`${data.kpis.learning_resources_available} available`}
            icon={<BookOpen className="h-5 w-5" />}
            accent="mint"
            onClick={() => navigate('/admin/resources')}
          />
        </div>

        {/* Weekly Activity + Industry Skill Overview */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card lg:col-span-6">
            <h2 className="text-sm font-bold text-content-primary">
              Assessment Activity (attempts per week)
            </h2>
            <div className="mt-4 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.weekly_assessment_activity}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#322F58' : '#ECE7FA'} />
                  <XAxis dataKey="label" tick={{ fill: isDark ? '#D4D0EC' : '#4E4C73', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: isDark ? '#D4D0EC' : '#4E4C73', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#252346' : '#FFFFFF',
                      borderColor: isDark ? '#4F4985' : '#E9DFFF',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="attempts" fill="#6542C8" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card lg:col-span-6">
            <h2 className="text-sm font-bold text-content-primary">Industry Skill Overview</h2>
            <div className="mt-4 space-y-3.5">
              {data.industry_skill_overview.map((item) => (
                <div key={item.skill_id} className="grid grid-cols-12 items-center gap-3 text-xs">
                  <span className="col-span-5 truncate font-semibold text-content-primary">
                    {item.skill_name}
                  </span>
                  <div className="col-span-5">
                    <ProgressBar value={Math.min(100, item.calculated_weight * 100)} />
                  </div>
                  <span className="col-span-2 text-right font-bold text-[#6542C8] dark:text-[#B49BFF]">
                    {item.calculated_weight.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[11px] text-content-muted">
              Weights shown combine Frequency (0.50), Recency (0.30), and Emphasis (0.20) pending final verified JDs.
            </p>
          </div>
        </div>

        {/* Recent Student Activity + Administrative Actions */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
            <h2 className="text-sm font-bold text-content-primary">🕒 Recent Student Activity</h2>
            <div className="mt-3 space-y-3 text-xs">
              {data.recent_student_activity.map((s, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 rounded-xl bg-surface-muted/50 px-3.5 py-2.5">
                  <div>
                    <p className="font-bold text-content-primary">{s.name}</p>
                    <p className="text-[11px] text-content-muted">{s.action}</p>
                  </div>
                  <span className="text-[11px] text-content-muted">
                    {new Date(s.timestamp).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
            <h2 className="text-sm font-bold text-content-primary">🛠️ Recent Administrative Actions</h2>
            <ul className="mt-3 space-y-2.5 text-xs">
              {data.recent_administrative_actions.map((act, idx) => (
                <li key={idx} className="flex items-start justify-between gap-2 rounded-xl bg-surface-muted/50 px-3.5 py-2.5">
                  <span className="font-medium text-content-primary">{act.action}</span>
                  <span className="shrink-0 text-[11px] text-content-muted">
                    {new Date(act.timestamp).toLocaleDateString()}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </AdminShell>
  )
}

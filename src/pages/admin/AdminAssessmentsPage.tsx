import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Edit3, Plus, Trash2 } from 'lucide-react'
import { AdminShell } from '../../components/layout/AdminShell'
import { Button, MetricCard } from '../../components/ui'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../services/apiClient'
import type { QuestionAdminDTO } from '../../types/api'

export function AdminAssessmentsPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [questions, setQuestions] = useState<QuestionAdminDTO[]>([])
  const [typeFilter, setTypeFilter] = useState<'all' | 'objective' | 'scenario_based'>('all')
  const [loading, setLoading] = useState(true)

  const loadQuestions = useCallback(async () => {
    try {
      const list = await apiFetch<QuestionAdminDTO[]>('/admin/questions')
      setQuestions(list)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load assessment bank.', 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    void loadQuestions()
  }, [loadQuestions])

  const handleDeleteOrDeactivate = async (id: number) => {
    try {
      const res = await apiFetch<{ message: string }>(`/admin/questions/${id}`, { method: 'DELETE' })
      showToast(res.message, 'info')
      await loadQuestions()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update question.', 'error')
    }
  }

  const filtered = questions.filter((q) => typeFilter === 'all' || q.question_type === typeFilter)
  const objectiveCount = questions.filter((q) => q.question_type === 'objective').length
  const scenarioCount = questions.filter((q) => q.question_type === 'scenario_based').length
  const categoriesCovered = new Set(questions.map((q) => q.category_id)).size

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-content-primary sm:text-3xl">
              Assessment Management
            </h1>
            <p className="mt-1 text-sm text-content-secondary">
              Maintain the QA Engineer question bank, competency mapping, and live previews.
            </p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/admin/assessments/new')}>
            Add Question
          </Button>
        </div>

        {/* 4 KPI Cards (Figma Page 10) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard title="Total questions" value={questions.length} accent="lavender" />
          <MetricCard title="Objective items" value={objectiveCount} accent="blue" />
          <MetricCard title="Scenario-based" value={scenarioCount} accent="yellow" />
          <MetricCard title="Competencies covered" value={categoriesCovered} accent="mint" />
        </div>

        <div className="flex flex-wrap gap-2">
          {(['all', 'objective', 'scenario_based'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                typeFilter === t
                  ? 'bg-[#6542C8] text-white'
                  : 'border border-border-subtle bg-surface text-content-secondary'
              }`}
            >
              {t.replace('_', '-')}
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-[18px] border border-border-subtle bg-surface shadow-card">
          <div className="max-h-[520px] overflow-auto">
            <table className="w-full min-w-[740px] border-collapse text-left text-xs">
              <thead className="sticky top-0 border-b border-border-subtle bg-surface-muted text-content-muted">
                <tr>
                  <th className="px-4 py-3 font-bold">ID</th>
                  <th className="px-4 py-3 font-bold">Question</th>
                  <th className="px-4 py-3 font-bold">Category · Skill</th>
                  <th className="px-4 py-3 font-bold">Level</th>
                  <th className="px-4 py-3 font-bold">Type</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-content-muted">
                      Loading question bank...
                    </td>
                  </tr>
                ) : (
                  filtered.map((q) => (
                    <tr key={q.id} className="hover:bg-surface-muted/30">
                      <td className="px-4 py-3 font-bold text-[#6542C8] dark:text-[#B49BFF]">Q-{q.id}</td>
                      <td className="max-w-md px-4 py-3 font-medium text-content-primary">{q.question_text}</td>
                      <td className="px-4 py-3 text-content-secondary">
                        {q.category_name} · {q.skill_name}
                      </td>
                      <td className="px-4 py-3 capitalize">{q.competency_level}</td>
                      <td className="px-4 py-3 capitalize">{q.question_type.replace('_', ' ')}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            q.is_active
                              ? 'bg-[#D9F4E8] text-[#175A3E] dark:bg-[#183A31] dark:text-emerald-200'
                              : 'bg-surface-muted text-content-muted'
                          }`}
                        >
                          {q.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <Button
                            size="sm"
                            variant="secondary"
                            leftIcon={<Edit3 className="h-3 w-3" />}
                            onClick={() => navigate(`/admin/assessments/${q.id}/edit`)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`Deactivate or delete Q-${q.id}`}
                            onClick={() => void handleDeleteOrDeactivate(q.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-500" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  )
}

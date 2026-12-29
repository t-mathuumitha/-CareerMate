import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react'
import { AdminShell } from '../../components/layout/AdminShell'
import { Button } from '../../components/ui'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../services/apiClient'
import type { AdminSkillDTO, CareerRoleDTO, QuestionAdminDTO } from '../../types/api'

const EMPTY_OPTIONS = [
  { option_label: 'A' as const, option_text: '', is_correct: true },
  { option_label: 'B' as const, option_text: '', is_correct: false },
  { option_label: 'C' as const, option_text: '', is_correct: false },
  { option_label: 'D' as const, option_text: '', is_correct: false },
]

export function AdminEditQuestionPage() {
  const { questionId } = useParams()
  const isNew = !questionId || questionId === 'new'
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [skills, setSkills] = useState<AdminSkillDTO[]>([])
  const [qaRoleId, setQaRoleId] = useState<number>(1)
  const [skillId, setSkillId] = useState<number>(0)
  const [questionType, setQuestionType] = useState<'objective' | 'scenario_based'>('objective')
  const [level, setLevel] = useState<'basic' | 'intermediate' | 'advanced'>('intermediate')
  const [scenarioText, setScenarioText] = useState('')
  const [questionText, setQuestionText] = useState('')
  const [explanation, setExplanation] = useState('')
  const [points, setPoints] = useState<number>(1)
  const [displayOrder, setDisplayOrder] = useState<number>(1)
  const [isActive, setIsActive] = useState(true)
  const [options, setOptions] = useState(EMPTY_OPTIONS)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([
      apiFetch<CareerRoleDTO[]>('/roles'),
      apiFetch<AdminSkillDTO[]>('/admin/skills'),
      isNew ? Promise.resolve(null) : apiFetch<QuestionAdminDTO[]>('/admin/questions'),
    ])
      .then(([roles, skillList, qList]) => {
        const qa = roles.find((r) => r.slug === 'qa-engineer') || roles[0]
        if (qa) setQaRoleId(qa.id)
        setSkills(skillList)
        if (isNew && skillList[0]) {
          setSkillId(skillList[0].id)
        } else if (qList) {
          const found = qList.find((q) => q.id === Number(questionId))
          if (found) {
            setQaRoleId(found.career_role_id)
            setSkillId(found.skill_id)
            setQuestionType(found.question_type as 'objective' | 'scenario_based')
            setLevel(found.competency_level as 'basic' | 'intermediate' | 'advanced')
            setScenarioText(found.scenario_text || '')
            setQuestionText(found.question_text)
            setExplanation(found.explanation || '')
            setPoints(found.points)
            setDisplayOrder(found.display_order)
            setIsActive(found.is_active)
            setOptions(
              found.options.map((o) => ({
                option_label: o.option_label as 'A' | 'B' | 'C' | 'D',
                option_text: o.option_text,
                is_correct: o.is_correct,
              }))
            )
          }
        }
      })
      .catch((err) => showToast(err instanceof Error ? err.message : 'Unable to load editor.', 'error'))
  }, [isNew, questionId, showToast])

  const selectedSkill = skills.find((s) => s.id === skillId)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedSkill) return
    setSaving(true)
    try {
      const payload = {
        career_role_id: qaRoleId,
        category_id: selectedSkill.category_id,
        skill_id: selectedSkill.id,
        question_type: questionType,
        competency_level: level,
        scenario_text: questionType === 'scenario_based' && scenarioText.trim() ? scenarioText.trim() : null,
        question_text: questionText.trim(),
        explanation: explanation.trim() || null,
        points: Number(points) || 1,
        display_order: Math.max(0, Number(displayOrder) || 0),
        is_active: isActive,
        options,
      }
      if (isNew) {
        await apiFetch('/admin/questions', { method: 'POST', body: JSON.stringify(payload) })
      } else {
        await apiFetch(`/admin/questions/${questionId}`, { method: 'PUT', body: JSON.stringify(payload) })
      }
      showToast('Question saved cleanly.', 'success')
      navigate('/admin/assessments')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save question.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate('/admin/assessments')}>
              Back
            </Button>
            <h1 className="text-2xl font-extrabold text-content-primary">
              {isNew ? 'Add Assessment Question' : `Edit Question · Q-${questionId}`}
            </h1>
          </div>
          <Button type="submit" form="question-editor-form" disabled={saving}>
            {saving ? 'Saving...' : 'Save Question'}
          </Button>
        </div>

        {/* Dual-Pane Editor & Student Preview (Figma Page 10) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form id="question-editor-form" onSubmit={handleSave} className="space-y-4 rounded-[20px] border border-border-subtle bg-surface p-6 shadow-card lg:col-span-7">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs font-semibold text-content-secondary">Mapped Skill</label>
                <select
                  value={skillId}
                  onChange={(e) => setSkillId(Number(e.target.value))}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-xs font-semibold"
                >
                  {skills.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.category_name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-content-secondary">Question Type</label>
                <select
                  value={questionType}
                  onChange={(e) => setQuestionType(e.target.value as 'objective' | 'scenario_based')}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-xs font-semibold"
                >
                  <option value="objective">Objective</option>
                  <option value="scenario_based">Scenario-based</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-content-secondary">Competency Level</label>
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value as 'basic' | 'intermediate' | 'advanced')}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-xs font-semibold"
                >
                  <option value="basic">Basic</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>

            {questionType === 'scenario_based' && (
              <div>
                <label className="text-xs font-semibold text-content-secondary">Scenario Context</label>
                <textarea
                  rows={3}
                  value={scenarioText}
                  onChange={(e) => setScenarioText(e.target.value)}
                  placeholder="Describe the QA situation or defect snippet..."
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface p-3 text-xs"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-content-secondary">Question Prompt</label>
              <textarea
                rows={3}
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface p-3 text-xs"
              />
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-bold text-content-primary">Answer Options (select exact single correct answer)</p>
              {options.map((opt, idx) => (
                <div key={opt.option_label} className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="correct_option"
                    aria-label={`Mark option ${opt.option_label} correct`}
                    checked={opt.is_correct}
                    onChange={() =>
                      setOptions((prev) =>
                        prev.map((o, i) => ({ ...o, is_correct: i === idx }))
                      )
                    }
                    className="h-4 w-4 accent-[#6542C8]"
                  />
                  <span className="w-6 text-xs font-bold">{opt.option_label}</span>
                  <input
                    type="text"
                    value={opt.option_text}
                    onChange={(e) =>
                      setOptions((prev) =>
                        prev.map((o, i) => (i === idx ? { ...o, option_text: e.target.value } : o))
                      )
                    }
                    placeholder={`Option ${opt.option_label} text`}
                    required
                    className="min-h-[40px] flex-1 rounded-xl border border-border-subtle bg-surface px-3 text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-content-secondary">Points (1–10)</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={points}
                  onChange={(e) => setPoints(Number(e.target.value))}
                  required
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-content-secondary">Display Order</label>
                <input
                  type="number"
                  min={0}
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(Number(e.target.value))}
                  required
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-xs font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-content-secondary">Feedback Explanation</label>
              <textarea
                rows={2}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface p-3 text-xs"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-4 w-4 accent-[#6542C8]" />
              Question active in assessment runner
            </label>
          </form>

          {/* Live Student Preview + Validation Checklist */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-[20px] border border-border-subtle bg-surface p-5 shadow-card">
              <span className="rounded-full bg-[#E9DFFF] px-3 py-1 text-[11px] font-bold text-[#6542C8]">
                👁️ Live Student Preview
              </span>
              {selectedSkill && (
                <p className="mt-3 text-xs font-bold text-[#6542C8]">
                  {selectedSkill.category_name} · {selectedSkill.name}
                </p>
              )}
              {questionType === 'scenario_based' && scenarioText && (
                <div className="mt-3 rounded-xl bg-[#B9C8FF]/45 p-3 text-xs text-[#242344] dark:bg-[#27335C] dark:text-white">
                  <strong>Scenario:</strong> {scenarioText}
                </div>
              )}
              <p className="mt-3 text-sm font-bold text-content-primary">
                {questionText || 'Your question prompt preview appears here...'}
              </p>
              <div className="mt-3 space-y-2">
                {options.map((opt) => (
                  <div
                    key={opt.option_label}
                    className={`rounded-xl border px-3 py-2 text-xs ${
                      opt.is_correct
                        ? 'border-[#6542C8] bg-[#E9DFFF]/50 font-semibold dark:bg-[#2F2957]'
                        : 'border-border-subtle'
                    }`}
                  >
                    <strong>{opt.option_label}.</strong> {opt.option_text || `Option ${opt.option_label}`}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[18px] border border-border-subtle bg-surface p-5 text-xs shadow-card">
              <p className="font-bold text-content-primary">Live Validation Checklist</p>
              {(() => {
                const checks = [
                  {
                    ok: Boolean(selectedSkill && selectedSkill.category_id > 0),
                    label: 'Skill & competency category aligned cleanly',
                  },
                  {
                    ok: questionText.trim().length >= 5,
                    label: 'Question prompt has at least 5 characters',
                  },
                  {
                    ok:
                      questionType === 'objective' || scenarioText.trim().length > 0,
                    label: 'Scenario context provided (when scenario-based)',
                  },
                  {
                    ok:
                      options.length === 4 &&
                      options.every((o) => o.option_text.trim().length > 0) &&
                      options.filter((o) => o.is_correct).length === 1,
                    label: 'All 4 A–D options filled with exactly 1 correct key',
                  },
                  {
                    ok: explanation.trim().length > 0,
                    label: 'Feedback explanation provided for student review',
                  },
                ]
                return (
                  <ul className="mt-2.5 space-y-1.5">
                    {checks.map((item) => (
                      <li
                        key={item.label}
                        className={`flex items-center gap-1.5 font-medium ${
                          item.ok
                            ? 'text-[#175A3E] dark:text-emerald-300'
                            : 'text-[#7A5900] dark:text-amber-300'
                        }`}
                      >
                        {item.ok ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        )}
                        {item.label}
                      </li>
                    ))}
                  </ul>
                )
              })()}
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  )
}

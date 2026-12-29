import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, FileText, XCircle } from 'lucide-react'
import { AdminShell } from '../../components/layout/AdminShell'
import { Button } from '../../components/ui'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../services/apiClient'
import type { AdminSkillDTO, ExtractedSkillDTO } from '../../types/api'

export function AdminSkillApprovalPage() {
  const { showToast } = useToast()
  const [items, setItems] = useState<ExtractedSkillDTO[]>([])
  const [skills, setSkills] = useState<AdminSkillDTO[]>([])
  const [filterStatus, setFilterStatus] = useState<'pending_review' | 'all' | 'corrected' | 'approved'>('pending_review')
  const [selected, setSelected] = useState<ExtractedSkillDTO | null>(null)

  const [targetSkillId, setTargetSkillId] = useState<number | ''>('')
  const [emphasisLabel, setEmphasisLabel] = useState<'mandatory' | 'standard' | 'preferred'>('standard')
  const [addSynonym, setAddSynonym] = useState(true)
  const [reviewNotes, setReviewNotes] = useState('')
  const [loading, setLoading] = useState(true)

  const loadData = useCallback(async () => {
    try {
      const [extList, skillList] = await Promise.all([
        apiFetch<ExtractedSkillDTO[]>(
          `/admin/extracted-skills?review_status=${filterStatus}`
        ),
        apiFetch<AdminSkillDTO[]>('/admin/skills'),
      ])
      setItems(extList)
      setSkills(skillList)
      if (extList.length > 0) {
        const pick = selected && extList.find((e) => e.id === selected.id) ? extList.find((e) => e.id === selected.id)! : extList[0]
        setSelected(pick)
        setTargetSkillId(pick.skill_id ?? '')
        setEmphasisLabel((pick.emphasis_label as 'mandatory' | 'standard' | 'preferred') || 'standard')
        setReviewNotes(pick.review_notes || '')
      } else {
        setSelected(null)
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load review queue.', 'error')
    } finally {
      setLoading(false)
    }
  }, [filterStatus, selected, showToast])

  useEffect(() => {
    void loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterStatus])

  const selectItem = (item: ExtractedSkillDTO) => {
    setSelected(item)
    setTargetSkillId(item.skill_id ?? '')
    setEmphasisLabel((item.emphasis_label as 'mandatory' | 'standard' | 'preferred') || 'standard')
    setReviewNotes(item.review_notes || '')
  }

  const handleReviewAction = async (statusVal: 'approved' | 'corrected' | 'rejected') => {
    if (!selected) return
    try {
      await apiFetch(`/admin/extracted-skills/${selected.id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          review_status: statusVal,
          skill_id: targetSkillId === '' ? null : Number(targetSkillId),
          add_synonym: statusVal === 'corrected' ? addSynonym : false,
          emphasis_label: emphasisLabel,
          review_notes: reviewNotes.trim() || null,
        }),
      })
      showToast(`Term '${selected.raw_term}' marked ${statusVal}.`, 'success')
      await loadData()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit review.', 'error')
    }
  }

  const handleBulkApprove = async () => {
    const ids = items.filter((i) => i.review_status === 'pending_review' && i.skill_id !== null).map((i) => i.id)
    if (ids.length === 0) return
    try {
      const res = await apiFetch<{ approved_count: number }>('/admin/extracted-skills/bulk-approve', {
        method: 'POST',
        body: JSON.stringify({ extracted_ids: ids }),
      })
      showToast(`Approved ${res.approved_count} extracted detections.`, 'success')
      await loadData()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bulk approve failed.', 'error')
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-content-primary sm:text-3xl">
              Skill Review & Approval
            </h1>
            <p className="mt-1 text-sm text-content-secondary">
              Inspect NLP evidence, resolve typos/synonyms (e.g., Cypres → Cypress), and approve industry terms.
            </p>
          </div>
          <Button
            leftIcon={<CheckCircle2 className="h-4 w-4" />}
            onClick={handleBulkApprove}
            disabled={items.filter((i) => i.review_status === 'pending_review').length === 0}
          >
            Bulk Approve Pending
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['pending_review', 'corrected', 'approved', 'all'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                filterStatus === st
                  ? 'bg-[#6542C8] text-white'
                  : 'border border-border-subtle bg-surface text-content-secondary hover:bg-surface-muted'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="h-64 animate-pulse rounded-[18px] bg-surface-muted" />
        ) : items.length === 0 ? (
          <div className="rounded-[18px] border border-border-subtle bg-surface p-8 text-center text-sm text-content-muted">
            No extracted skill occurrences in this queue filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Queue (Figma Page 10) */}
            <div className="max-h-[540px] space-y-2.5 overflow-y-auto pr-1 lg:col-span-4">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectItem(item)}
                  className={`w-full rounded-[16px] border p-4 text-left transition ${
                    selected?.id === item.id
                      ? 'border-2 border-[#6542C8] bg-[#E9DFFF]/50 dark:border-[#9B7AEA] dark:bg-[#2F2957]'
                      : 'border-border-subtle bg-surface hover:bg-surface-muted/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-content-primary">{item.raw_term}</span>
                    <span className="rounded-full bg-[#FFF0C2] px-2 py-0.5 text-[10px] font-bold capitalize text-[#7A5900]">
                      {item.review_status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-content-muted">
                    Mapped: {item.skill_name || 'Unmapped'} · Method: {item.matched_method}
                  </p>
                </button>
              ))}
            </div>

            {/* Right Split-Pane Verification Card */}
            {selected && (
              <div className="rounded-[20px] border border-border-subtle bg-surface p-6 shadow-card lg:col-span-8">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-extrabold text-content-primary">
                      Review skill "{selected.raw_term}"
                    </h2>
                    <p className="mt-0.5 text-xs text-content-muted">
                      Detected via <strong>{selected.matched_method}</strong> · Confidence{' '}
                      <strong>{(selected.confidence_score * 100).toFixed(0)}%</strong> · From{' '}
                      <strong>{selected.job_title}</strong> ({selected.company})
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-content-secondary">Canonical Skill Mapping</label>
                    <select
                      value={targetSkillId}
                      onChange={(e) => setTargetSkillId(e.target.value ? Number(e.target.value) : '')}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-xs font-semibold"
                    >
                      <option value="">-- Select canonical skill --</option>
                      {skills.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.category_name})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-content-secondary">Requirement Emphasis</label>
                    <select
                      value={emphasisLabel}
                      onChange={(e) =>
                        setEmphasisLabel(e.target.value as 'mandatory' | 'standard' | 'preferred')
                      }
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-xs font-semibold"
                    >
                      <option value="mandatory">Mandatory (1.00)</option>
                      <option value="standard">Standard (0.65)</option>
                      <option value="preferred">Preferred (0.35)</option>
                    </select>
                  </div>
                </div>

                <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-content-secondary">
                  <input
                    type="checkbox"
                    checked={addSynonym}
                    onChange={(e) => setAddSynonym(e.target.checked)}
                    className="h-4 w-4 accent-[#6542C8]"
                  />
                  Register "{selected.raw_term}" as a normalized synonym when saving correction
                </label>

                <div className="mt-5 rounded-2xl bg-[#B9C8FF]/45 p-4 dark:bg-[#27335C]">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-[#242344] dark:text-[#B9C8FF]">
                    <FileText className="h-4 w-4" /> Traceable Source JD Excerpt
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#242344] dark:text-[#F5F3FF]">
                    "{selected.source_excerpt}"
                  </p>
                </div>

                <div className="mt-4">
                  <label className="text-xs font-semibold text-content-secondary">Reviewer Notes (optional)</label>
                  <input
                    type="text"
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="e.g. Normalized typo Cypres -> Cypress"
                    className="mt-1.5 min-h-[40px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-xs"
                  />
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Button
                    leftIcon={<CheckCircle2 className="h-4 w-4" />}
                    onClick={() => void handleReviewAction('approved')}
                  >
                    Approve & Save Requirement
                  </Button>
                  <Button variant="secondary" onClick={() => void handleReviewAction('corrected')}>
                    Apply Correction & Synonym
                  </Button>
                  <Button
                    variant="danger"
                    leftIcon={<XCircle className="h-4 w-4" />}
                    onClick={() => void handleReviewAction('rejected')}
                  >
                    Reject Detection
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  )
}

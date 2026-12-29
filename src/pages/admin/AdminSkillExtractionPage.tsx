import React, { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, RefreshCw, Sliders } from 'lucide-react'
import { AdminShell } from '../../components/layout/AdminShell'
import { Button, Input, Modal } from '../../components/ui'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../services/apiClient'
import type { CareerRoleDTO, IndustrySkillWeightDTO } from '../../types/api'

export function AdminSkillExtractionPage() {
  const { showToast } = useToast()
  const [weights, setWeights] = useState<IndustrySkillWeightDTO[]>([])
  const [qaRoleId, setQaRoleId] = useState<number>(1)
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'pending_review' | 'overridden'>('all')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const [editItem, setEditItem] = useState<IndustrySkillWeightDTO | null>(null)
  const [freqVal, setFreqVal] = useState('')
  const [recVal, setRecVal] = useState('')
  const [emphVal, setEmphVal] = useState('')

  const loadWeights = useCallback(async () => {
    try {
      const roles = await apiFetch<CareerRoleDTO[]>('/roles')
      const qa = roles.find((r) => r.slug === 'qa-engineer') || roles[0]
      if (qa) {
        setQaRoleId(qa.id)
        const list = await apiFetch<IndustrySkillWeightDTO[]>(`/admin/weights?career_role_id=${qa.id}`)
        setWeights(list)
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load industry weights.', 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    void loadWeights()
  }, [loadWeights])

  const handleRecalculate = async () => {
    setBusy(true)
    try {
      const updated = await apiFetch<IndustrySkillWeightDTO[]>(
        `/admin/weights/recalculate?career_role_id=${qaRoleId}&auto_approve=false`,
        { method: 'POST' }
      )
      setWeights(updated)
      showToast('Recalculated 0.50*Freq + 0.30*Recency + 0.20*Emphasis from approved JDs.', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Recalculation failed.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleApproveAll = async () => {
    setBusy(true)
    try {
      await apiFetch(`/admin/weights/approve-all?career_role_id=${qaRoleId}`, { method: 'POST' })
      await loadWeights()
      showToast('All industry skill weights approved.', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Approve failed.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleApproveSingle = async (w: IndustrySkillWeightDTO) => {
    try {
      await apiFetch(`/admin/weights/${w.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ review_status: 'approved', recalculate_normalized: true }),
      })
      await loadWeights()
      showToast(`Approved weight for ${w.skill_name}.`, 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to approve weight.', 'error')
    }
  }

  const handleOverrideSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editItem) return
    try {
      await apiFetch(`/admin/weights/${editItem.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          frequency_norm: Number(freqVal),
          recency_norm: Number(recVal),
          emphasis_norm: Number(emphVal),
          review_status: 'overridden',
          recalculate_normalized: true,
        }),
      })
      setEditItem(null)
      await loadWeights()
      showToast(`Updated factors and re-normalized weights.`, 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid weight factors.', 'error')
    }
  }

  const filtered = weights.filter((w) => statusFilter === 'all' || w.review_status === statusFilter)

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-content-primary sm:text-3xl">
              Industry Skill Extraction & Weighting
            </h1>
            <p className="mt-1 text-sm text-content-secondary">
              Review normalized skill demand factors derived from approved job descriptions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              leftIcon={<RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />}
              onClick={handleRecalculate}
              disabled={busy}
            >
              Recalculate Weights
            </Button>
            <Button leftIcon={<CheckCircle2 className="h-4 w-4" />} onClick={handleApproveAll} disabled={busy}>
              Approve All Weights
            </Button>
          </div>
        </div>

        {/* Formula Transparency Banner (Figma Page 10) */}
        <div className="rounded-[20px] bg-gradient-to-r from-[#6542C8] to-[#8C68EB] p-5 text-white shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#E9DFFF]">
            Proposed Skill Weighting Methodology
          </p>
          <p className="mt-1 text-lg font-extrabold sm:text-2xl">
            Skill Weight = 0.50 (Frequency) + 0.30 (Recency) + 0.20 (Emphasis)
          </p>
          <p className="mt-1.5 text-xs text-[#E9DFFF]">
            Each factor is normalized to a 0–1 scale, and normalized weights sum to 1.00 across active QA framework skills.
            Coefficients are documented as initial project design choices, not universal industry constants.
          </p>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {(['all', 'approved', 'pending_review', 'overridden'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                statusFilter === tab
                  ? 'bg-[#6542C8] text-white'
                  : 'border border-border-subtle bg-surface text-content-secondary hover:bg-surface-muted'
              }`}
            >
              {tab.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Metrics Table */}
        <div className="overflow-hidden rounded-[18px] border border-border-subtle bg-surface shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead className="border-b border-border-subtle bg-surface-muted/70 text-content-muted">
                <tr>
                  <th className="px-4 py-3 font-bold">Canonical Skill</th>
                  <th className="px-4 py-3 font-bold">Category</th>
                  <th className="px-4 py-3 font-bold">JDs</th>
                  <th className="px-4 py-3 font-bold">Freq (0.50)</th>
                  <th className="px-4 py-3 font-bold">Recency (0.30)</th>
                  <th className="px-4 py-3 font-bold">Emph (0.20)</th>
                  <th className="px-4 py-3 font-bold">Calc. Wt</th>
                  <th className="px-4 py-3 font-bold">Norm. Wt</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {loading ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-8 text-center text-content-muted">
                      Loading skill weights...
                    </td>
                  </tr>
                ) : (
                  filtered.map((w) => (
                    <tr key={w.id} className="hover:bg-surface-muted/30">
                      <td className="px-4 py-3 font-bold text-content-primary">{w.skill_name}</td>
                      <td className="px-4 py-3 text-content-secondary">{w.category_name}</td>
                      <td className="px-4 py-3 font-semibold">{w.jd_occurrence_count}</td>
                      <td className="px-4 py-3">{w.frequency_norm.toFixed(2)}</td>
                      <td className="px-4 py-3">{w.recency_norm.toFixed(2)}</td>
                      <td className="px-4 py-3">{w.emphasis_norm.toFixed(2)}</td>
                      <td className="px-4 py-3 font-extrabold text-[#6542C8] dark:text-[#B49BFF]">
                        {w.calculated_weight.toFixed(3)}
                      </td>
                      <td className="px-4 py-3 font-semibold">{(w.normalized_weight * 100).toFixed(1)}%</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                            w.review_status === 'approved' || w.review_status === 'overridden'
                              ? 'bg-[#D9F4E8] text-[#175A3E] dark:bg-[#183A31] dark:text-emerald-200'
                              : 'bg-[#FFF0C2] text-[#7A5900] dark:bg-[#3D3522] dark:text-[#FFF0C2]'
                          }`}
                        >
                          {w.review_status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <Button
                            size="sm"
                            variant="secondary"
                            leftIcon={<Sliders className="h-3 w-3" />}
                            onClick={() => {
                              setEditItem(w)
                              setFreqVal(String(w.frequency_norm))
                              setRecVal(String(w.recency_norm))
                              setEmphVal(String(w.emphasis_norm))
                            }}
                          >
                            Edit
                          </Button>
                          {w.review_status !== 'approved' && (
                            <Button size="sm" onClick={() => void handleApproveSingle(w)}>
                              Approve
                            </Button>
                          )}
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

      <Modal
        isOpen={Boolean(editItem)}
        onClose={() => setEditItem(null)}
        title={editItem ? `Adjust Weight Factors — ${editItem.skill_name}` : 'Adjust Weight Factors'}
        subtitle="Factors must remain on a 0.00 to 1.00 normalized scale."
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditItem(null)}>Cancel</Button>
            <Button type="submit" form="weight-override-form">Save & Re-normalize</Button>
          </>
        }
      >
        <form id="weight-override-form" onSubmit={handleOverrideSave} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input label="Frequency (0–1)" type="number" step="0.01" min={0} max={1} value={freqVal} onChange={(e) => setFreqVal(e.target.value)} required />
          <Input label="Recency (0–1)" type="number" step="0.01" min={0} max={1} value={recVal} onChange={(e) => setRecVal(e.target.value)} required />
          <Input label="Emphasis (0–1)" type="number" step="0.01" min={0} max={1} value={emphVal} onChange={(e) => setEmphVal(e.target.value)} required />
        </form>
      </Modal>
    </AdminShell>
  )
}

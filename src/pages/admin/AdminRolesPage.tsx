import React, { useCallback, useEffect, useState } from 'react'
import { Edit3, Plus, Trash2 } from 'lucide-react'
import { AdminShell } from '../../components/layout/AdminShell'
import { Button, Input, Modal } from '../../components/ui'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../services/apiClient'
import type { AdminSkillDTO, CareerRoleDTO } from '../../types/api'

export function AdminRolesPage() {
  const { showToast } = useToast()
  const [roles, setRoles] = useState<CareerRoleDTO[]>([])
  const [qaSkills, setQaSkills] = useState<AdminSkillDTO[]>([])
  const [roleModalOpen, setRoleModalOpen] = useState(false)
  const [editingRole, setEditingRole] = useState<CareerRoleDTO | null>(null)
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [skillModalOpen, setSkillModalOpen] = useState(false)
  const [synonymSkill, setSynonymSkill] = useState<AdminSkillDTO | null>(null)

  const [newTitle, setNewTitle] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newStatus, setNewStatus] = useState<'planned' | 'active' | 'archived'>('planned')

  const [catName, setCatName] = useState('')
  const [catType, setCatType] = useState<'technical' | 'professional'>('technical')
  const [catDesc, setCatDesc] = useState('')

  const [skillName, setSkillName] = useState('')
  const [skillCatId, setSkillCatId] = useState<number>(0)
  const [skillType, setSkillType] = useState<'technical' | 'professional'>('technical')
  const [targetScore, setTargetScore] = useState('75')

  const [synonymText, setSynonymText] = useState('')

  const loadAll = useCallback(async () => {
    try {
      const rList = await apiFetch<CareerRoleDTO[]>('/roles?include_archived=true')
      setRoles(rList)
      const qa = rList.find((r) => r.slug === 'qa-engineer') || rList[0]
      if (qa) {
        if (qa.categories[0]) {
          setSkillCatId((prev) => prev || qa.categories[0].id)
        }
        const sk = await apiFetch<AdminSkillDTO[]>(`/admin/skills?career_role_id=${qa.id}`)
        setQaSkills(sk)
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load roles & skills.', 'error')
    }
  }, [showToast])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const qaRole = roles.find((r) => r.slug === 'qa-engineer') || roles[0]

  const openCreateRoleModal = () => {
    setEditingRole(null)
    setNewTitle('')
    setNewDesc('')
    setNewStatus('planned')
    setRoleModalOpen(true)
  }

  const openEditRoleModal = (role: CareerRoleDTO) => {
    setEditingRole(role)
    setNewTitle(role.title)
    setNewDesc(role.description || '')
    setNewStatus((role.status as 'planned' | 'active' | 'archived') || 'planned')
    setRoleModalOpen(true)
  }

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingRole) {
        await apiFetch(`/admin/roles/${editingRole.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ title: newTitle, description: newDesc, status: newStatus }),
        })
        showToast('Career role updated.', 'success')
      } else {
        await apiFetch('/admin/roles', {
          method: 'POST',
          body: JSON.stringify({ title: newTitle, description: newDesc, status: newStatus }),
        })
        showToast('Career role created.', 'success')
      }
      setRoleModalOpen(false)
      setEditingRole(null)
      setNewTitle('')
      setNewDesc('')
      await loadAll()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save career role.', 'error')
    }
  }

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!qaRole) return
    try {
      await apiFetch('/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          career_role_id: qaRole.id,
          name: catName,
          category_type: catType,
          description: catDesc.trim() || null,
        }),
      })
      setCategoryModalOpen(false)
      setCatName('')
      setCatDesc('')
      await loadAll()
      showToast('Competency category created.', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create category.', 'error')
    }
  }

  const handleCreateSkill = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!qaRole) return
    try {
      await apiFetch('/admin/skills', {
        method: 'POST',
        body: JSON.stringify({
          career_role_id: qaRole.id,
          category_id: skillCatId,
          name: skillName,
          skill_type: skillType,
          target_score_pct: Number(targetScore),
        }),
      })
      setSkillModalOpen(false)
      setSkillName('')
      await loadAll()
      showToast('Skill added to QA Engineer framework.', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to create skill.', 'error')
    }
  }

  const handleAddSynonym = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!synonymSkill) return
    try {
      await apiFetch('/admin/synonyms', {
        method: 'POST',
        body: JSON.stringify({
          skill_id: synonymSkill.id,
          synonym: synonymText.trim(),
          source: 'manual',
        }),
      })
      setSynonymSkill(null)
      setSynonymText('')
      await loadAll()
      showToast('Skill synonym registered.', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add synonym.', 'error')
    }
  }

  const handleDeleteSynonym = async (synId: number) => {
    try {
      await apiFetch(`/admin/synonyms/${synId}`, { method: 'DELETE' })
      await loadAll()
      showToast('Synonym removed.', 'info')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete synonym.', 'error')
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-content-primary sm:text-3xl">
              Career Role Management
            </h1>
            <p className="mt-1 text-sm text-content-secondary">
              Manage the career roles students can choose. QA Engineer is the active initial pathway.
            </p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateRoleModal}>
            Add Career Role
          </Button>
        </div>

        {/* Career Roles Table */}
        <div className="overflow-hidden rounded-[18px] border border-border-subtle bg-surface shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] border-collapse text-left text-xs">
              <thead className="border-b border-border-subtle bg-surface-muted/60 text-content-muted">
                <tr>
                  <th className="px-4 py-3 font-bold">Career Role</th>
                  <th className="px-4 py-3 font-bold">Description</th>
                  <th className="px-4 py-3 font-bold">Categories</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {roles.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-bold text-content-primary">{r.title}</td>
                    <td className="px-4 py-3 text-content-secondary">{r.description}</td>
                    <td className="px-4 py-3 font-semibold">{r.category_count}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                          r.status === 'active'
                            ? 'bg-[#D9F4E8] text-[#175A3E] dark:bg-[#183A31] dark:text-emerald-200'
                            : r.status === 'archived'
                              ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-200'
                              : 'bg-surface-muted text-content-muted'
                        }`}
                      >
                        {r.status === 'active' ? 'Active' : r.status === 'archived' ? 'Archived' : 'Planned'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                        onClick={() => openEditRoleModal(r)}
                      >
                        Edit / Status
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* QA Categories & Canonical Skills */}
        {qaRole && (
          <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-content-primary">
                  QA Engineer — Required Competency Categories & Skills
                </h2>
                <p className="text-xs text-content-muted">
                  {qaRole.categories.length} competency categories · {qaSkills.length} canonical skills tracked for assessment & NLP extraction
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => setCategoryModalOpen(true)}
                >
                  Add Category
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => setSkillModalOpen(true)}
                >
                  Add Canonical Skill
                </Button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {qaRole.categories.map((cat) => (
                <span
                  key={cat.id}
                  className="rounded-full bg-[#E9DFFF] px-3 py-1 text-xs font-bold text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]"
                >
                  {cat.name} ({cat.skill_count} skills)
                </span>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {qaSkills.map((s) => (
                <div key={s.id} className="rounded-2xl border border-border-subtle bg-surface-muted/40 p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-content-primary">{s.name}</span>
                    <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-content-muted">
                      Target {s.target_score_pct}%
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-content-muted">{s.category_name}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {s.synonyms.map((syn) => (
                      <span
                        key={syn.id}
                        className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface px-2 py-0.5 text-[10px] text-content-secondary"
                      >
                        {syn.synonym}
                        <button
                          type="button"
                          aria-label={`Remove synonym ${syn.synonym}`}
                          onClick={() => void handleDeleteSynonym(syn.id)}
                          className="text-content-muted hover:text-red-500"
                        >
                          <Trash2 className="h-2.5 w-2.5" />
                        </button>
                      </span>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setSynonymSkill(s)
                        setSynonymText('')
                      }}
                      className="rounded-full bg-[#E9DFFF] px-2 py-0.5 text-[10px] font-bold text-[#6542C8] hover:brightness-95 dark:bg-[#2F2957] dark:text-[#D5C7FF]"
                    >
                      + Synonym
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Career Role Modal */}
      <Modal
        isOpen={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title={editingRole ? `Edit Role — ${editingRole.title}` : 'Add Career Role'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRoleModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="career-role-form">Save Role</Button>
          </>
        }
      >
        <form id="career-role-form" onSubmit={handleSaveRole} className="space-y-3">
          <Input label="Role Name" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} required />
          <div>
            <label className="text-xs font-semibold text-content-secondary">Role Status</label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as 'planned' | 'active' | 'archived')}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface p-2.5 text-xs"
            >
              <option value="planned">Planned (Coming soon)</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-content-secondary">Role Description</label>
            <textarea
              rows={3}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface p-2.5 text-xs"
            />
          </div>
        </form>
      </Modal>

      {/* Add Category Modal */}
      <Modal
        isOpen={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        title="Add Competency Category"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCategoryModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="category-form">Save Category</Button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleCreateCategory} className="space-y-3">
          <Input label="Category Name" value={catName} onChange={(e) => setCatName(e.target.value)} required />
          <div>
            <label className="text-xs font-semibold text-content-secondary">Category Type</label>
            <select
              value={catType}
              onChange={(e) => setCatType(e.target.value as 'technical' | 'professional')}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface p-2.5 text-xs"
            >
              <option value="technical">Technical</option>
              <option value="professional">Professional</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-content-secondary">Description (optional)</label>
            <textarea
              rows={2}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface p-2.5 text-xs"
            />
          </div>
        </form>
      </Modal>

      {/* Add Skill Modal */}
      <Modal
        isOpen={skillModalOpen}
        onClose={() => setSkillModalOpen(false)}
        title="Add QA Competency Skill"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSkillModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="skill-form">Save Skill</Button>
          </>
        }
      >
        <form id="skill-form" onSubmit={handleCreateSkill} className="space-y-3">
          <Input label="Canonical Skill Name" value={skillName} onChange={(e) => setSkillName(e.target.value)} required />
          <div>
            <label className="text-xs font-semibold text-content-secondary">Competency Category</label>
            <select
              value={skillCatId}
              onChange={(e) => setSkillCatId(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface p-2.5 text-xs"
            >
              {qaRole?.categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-content-secondary">Skill Type</label>
              <select
                value={skillType}
                onChange={(e) => setSkillType(e.target.value as 'technical' | 'professional')}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface p-2.5 text-xs"
              >
                <option value="technical">Technical</option>
                <option value="professional">Professional</option>
              </select>
            </div>
            <Input
              label="Target Benchmark (%)"
              type="number"
              min={0}
              max={100}
              value={targetScore}
              onChange={(e) => setTargetScore(e.target.value)}
              required
            />
          </div>
        </form>
      </Modal>

      {/* Add Synonym Modal */}
      <Modal
        isOpen={Boolean(synonymSkill)}
        onClose={() => setSynonymSkill(null)}
        title={synonymSkill ? `Add Synonym — ${synonymSkill.name}` : 'Add Skill Synonym'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSynonymSkill(null)}>Cancel</Button>
            <Button type="submit" form="synonym-form">Add Synonym</Button>
          </>
        }
      >
        <form id="synonym-form" onSubmit={handleAddSynonym} className="space-y-3">
          <Input
            label="Alternative Term / Keyword"
            value={synonymText}
            onChange={(e) => setSynonymText(e.target.value)}
            placeholder="e.g. playwright test runner"
            required
          />
        </form>
      </Modal>
    </AdminShell>
  )
}

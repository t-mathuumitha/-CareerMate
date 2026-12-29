import React, { useCallback, useEffect, useState } from 'react'
import { Edit3, ExternalLink, Plus, Trash2 } from 'lucide-react'
import { AdminShell } from '../../components/layout/AdminShell'
import { Button, Input, MetricCard, Modal } from '../../components/ui'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch, safeExternalHref } from '../../services/apiClient'
import type { AdminSkillDTO, LearningResourceDTO } from '../../types/api'

export function AdminResourcesPage() {
  const { showToast } = useToast()
  const [resources, setResources] = useState<LearningResourceDTO[]>([])
  const [skills, setSkills] = useState<AdminSkillDTO[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editingResource, setEditingResource] = useState<LearningResourceDTO | null>(null)
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'broken_link' | 'archived'>('all')

  const [skillId, setSkillId] = useState<number>(0)
  const [title, setTitle] = useState('')
  const [provider, setProvider] = useState('')
  const [resourceType, setResourceType] = useState<'documentation' | 'video_course' | 'tutorial' | 'practice_lab' | 'article'>('documentation')
  const [externalUrl, setExternalUrl] = useState('')
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner')
  const [duration, setDuration] = useState('2 hrs')
  const [desc, setDesc] = useState('')
  const [availabilityStatus, setAvailabilityStatus] = useState<'available' | 'broken_link' | 'archived'>('available')

  const loadAll = useCallback(async () => {
    try {
      const [resList, skillList] = await Promise.all([
        apiFetch<LearningResourceDTO[]>('/admin/resources'),
        apiFetch<AdminSkillDTO[]>('/admin/skills'),
      ])
      setResources(resList)
      setSkills(skillList)
      if (skillList[0]) {
        setSkillId((prev) => prev || skillList[0].id)
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load learning resources.', 'error')
    }
  }, [showToast])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const openCreateModal = () => {
    setEditingResource(null)
    setSkillId(skills[0]?.id || 0)
    setTitle('')
    setProvider('')
    setResourceType('documentation')
    setExternalUrl('')
    setDifficulty('beginner')
    setDuration('2 hrs')
    setDesc('')
    setAvailabilityStatus('available')
    setModalOpen(true)
  }

  const openEditModal = (res: LearningResourceDTO) => {
    setEditingResource(res)
    setSkillId(res.skill_id)
    setTitle(res.title)
    setProvider(res.provider)
    setResourceType(res.resource_type as typeof resourceType)
    setExternalUrl(res.external_url)
    setDifficulty((res.difficulty_level as typeof difficulty) || 'beginner')
    setDuration(res.estimated_duration || '2 hrs')
    setDesc(res.description || '')
    setAvailabilityStatus((res.availability_status as typeof availabilityStatus) || 'available')
    setModalOpen(true)
  }

  const handleSaveResource = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const payload = {
        skill_id: skillId,
        title,
        provider,
        resource_type: resourceType,
        external_url: externalUrl,
        difficulty_level: difficulty,
        estimated_duration: duration,
        description: desc || null,
        availability_status: availabilityStatus,
      }
      if (editingResource) {
        await apiFetch(`/admin/resources/${editingResource.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        showToast('Learning resource updated.', 'success')
      } else {
        await apiFetch('/admin/resources', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        showToast('External learning resource added.', 'success')
      }
      setModalOpen(false)
      setEditingResource(null)
      setTitle('')
      setProvider('')
      setExternalUrl('')
      setDesc('')
      await loadAll()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save resource.', 'error')
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await apiFetch(`/admin/resources/${id}`, { method: 'DELETE' })
      await loadAll()
      showToast('Resource deleted.', 'info')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete resource.', 'error')
    }
  }

  const filtered = resources.filter(
    (r) => statusFilter === 'all' || r.availability_status === statusFilter
  )

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-content-primary sm:text-3xl">
              Learning Resource Management
            </h1>
            <p className="mt-1 text-sm text-content-secondary">
              Curate external learning recommendations linked directly to QA industry skills.
            </p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
            Add Learning Resource
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard title="Resources listed" value={resources.length} accent="lavender" />
          <MetricCard
            title="Available links"
            value={resources.filter((r) => r.availability_status === 'available').length}
            accent="mint"
          />
          <MetricCard title="Mapped QA skills" value={new Set(resources.map((r) => r.skill_id)).size} accent="blue" />
        </div>

        <div className="flex flex-wrap gap-2">
          {(['all', 'available', 'broken_link', 'archived'] as const).map((tab) => (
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

        <div className="overflow-hidden rounded-[18px] border border-border-subtle bg-surface shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead className="border-b border-border-subtle bg-surface-muted/60 text-content-muted">
                <tr>
                  <th className="px-4 py-3 font-bold">Resource Title</th>
                  <th className="px-4 py-3 font-bold">Linked Skill</th>
                  <th className="px-4 py-3 font-bold">Platform</th>
                  <th className="px-4 py-3 font-bold">Type</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filtered.map((res) => {
                  const safeHref = safeExternalHref(res.external_url)
                  return (
                    <tr key={res.id} className="hover:bg-surface-muted/30">
                      <td className="px-4 py-3 font-bold text-content-primary">{res.title}</td>
                      <td className="px-4 py-3 text-[#6542C8] dark:text-[#B49BFF]">{res.skill_name}</td>
                      <td className="px-4 py-3 text-content-secondary">{res.provider}</td>
                      <td className="px-4 py-3 capitalize">{res.resource_type.replace('_', ' ')}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                            res.availability_status === 'available'
                              ? 'bg-[#D9F4E8] text-[#175A3E] dark:bg-[#183A31] dark:text-emerald-200'
                              : res.availability_status === 'broken_link'
                                ? 'bg-[#FFF0C2] text-[#7A5900] dark:bg-[#3D3522] dark:text-[#FFF0C2]'
                                : 'bg-surface-muted text-content-muted'
                          }`}
                        >
                          {res.availability_status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {safeHref && (
                            <a
                              href={safeHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${res.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#6542C8] hover:bg-[#E9DFFF]/50 dark:text-[#B49BFF]"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          )}
                          <Button
                            size="sm"
                            variant="secondary"
                            aria-label={`Edit ${res.title}`}
                            leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                            onClick={() => openEditModal(res)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`Delete ${res.title}`}
                            onClick={() => void handleDelete(res.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-500" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingResource ? 'Edit Learning Resource' : 'Add Learning Resource'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="resource-form">
              {editingResource ? 'Save Changes' : 'Save Resource'}
            </Button>
          </>
        }
      >
        <form id="resource-form" onSubmit={handleSaveResource} className="space-y-3">
          <Input label="Resource Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-content-secondary">Related QA Skill</label>
              <select
                value={skillId}
                onChange={(e) => setSkillId(Number(e.target.value))}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-xs"
              >
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <Input label="Platform / Provider" value={provider} onChange={(e) => setProvider(e.target.value)} required />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-content-secondary">Type</label>
              <select
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value as typeof resourceType)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-xs"
              >
                <option value="documentation">Documentation</option>
                <option value="tutorial">Tutorial</option>
                <option value="video_course">Video Course</option>
                <option value="practice_lab">Practice Lab</option>
                <option value="article">Article</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-content-secondary">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-xs"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-content-secondary">Availability</label>
              <select
                value={availabilityStatus}
                onChange={(e) => setAvailabilityStatus(e.target.value as typeof availabilityStatus)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-xs"
              >
                <option value="available">Available</option>
                <option value="broken_link">Broken link</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Input label="External URL (http/https)" type="url" value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} placeholder="https://..." required />
            </div>
            <Input label="Duration" value={duration} onChange={(e) => setDuration(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-semibold text-content-secondary">Short Description</label>
            <textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} className="mt-1 w-full rounded-xl border border-border-subtle bg-surface p-2.5 text-xs" />
          </div>
        </form>
      </Modal>
    </AdminShell>
  )
}

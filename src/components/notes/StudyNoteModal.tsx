import { useEffect, useState } from 'react'
import { Pin } from 'lucide-react'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { apiFetch } from '../../services/apiClient'
import { useToast } from '../../contexts/ToastContext'
import type {
  LearningResourceDTO,
  StudyNoteDTO,
  StudyNoteProgressTag,
} from '../../types/api'

interface StudyNoteModalProps {
  isOpen: boolean
  onClose: () => void
  onSaved: (note: StudyNoteDTO, isEdit: boolean) => void
  resources: LearningResourceDTO[]
  initialNote?: StudyNoteDTO | null
  defaultResource?: LearningResourceDTO | null
}

const PROGRESS_OPTIONS: Array<{ value: StudyNoteProgressTag; label: string }> = [
  { value: 'learning', label: 'Learning' },
  { value: 'practicing', label: 'Practicing' },
  { value: 'needs_review', label: 'Needs Review' },
  { value: 'completed', label: 'Completed' },
]

export function StudyNoteModal({
  isOpen,
  onClose,
  onSaved,
  resources,
  initialNote = null,
  defaultResource = null,
}: StudyNoteModalProps) {
  const { showToast } = useToast()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [resourceId, setResourceId] = useState<string>('')
  const [progressTag, setProgressTag] = useState<StudyNoteProgressTag>('learning')
  const [tagsInput, setTagsInput] = useState('')
  const [isPinned, setIsPinned] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const isEdit = Boolean(initialNote)

  useEffect(() => {
    if (!isOpen) return
    if (initialNote) {
      setTitle(initialNote.title)
      setContent(initialNote.content)
      setResourceId(initialNote.resource_id !== null ? String(initialNote.resource_id) : '')
      setProgressTag(initialNote.progress_tag)
      setTagsInput(initialNote.tags.join(', '))
      setIsPinned(initialNote.is_pinned)
    } else {
      setTitle(defaultResource ? `${defaultResource.skill_name} Notes` : '')
      setContent('')
      setResourceId(defaultResource ? String(defaultResource.id) : '')
      setProgressTag('learning')
      setTagsInput(
        defaultResource
          ? defaultResource.skill_name.toLowerCase().split(/[&/]/)[0].trim()
          : ''
      )
      setIsPinned(false)
    }
    setErrorMsg(null)
  }, [isOpen, initialNote, defaultResource])

  const handleSave = async () => {
    const cleanTitle = title.trim()
    const cleanContent = content.trim()
    if (cleanTitle.length < 2) {
      setErrorMsg('Please enter a note title (at least 2 characters).')
      return
    }
    if (!cleanContent) {
      setErrorMsg('Please write your study notes before saving.')
      return
    }

    const selectedRes = resourceId
      ? resources.find((r) => String(r.id) === resourceId) ?? null
      : null

    setSaving(true)
    setErrorMsg(null)
    try {
      const payload = {
        title: cleanTitle,
        content: cleanContent,
        resource_id: selectedRes ? selectedRes.id : null,
        skill_id: selectedRes ? selectedRes.skill_id : (initialNote?.skill_id ?? null),
        progress_tag: progressTag,
        tags: tagsInput,
        is_pinned: isPinned,
      }
      const saved = isEdit && initialNote
        ? await apiFetch<StudyNoteDTO>(`/notes/${initialNote.id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await apiFetch<StudyNoteDTO>('/notes', {
            method: 'POST',
            body: JSON.stringify(payload),
          })
      onSaved(saved, isEdit)
      showToast(
        isEdit ? 'Study note updated.' : 'Study note saved!',
        'success'
      )
      onClose()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save study note.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Study Note' : 'New Study Note'}
      subtitle={
        defaultResource && !isEdit
          ? `Linked to ${defaultResource.title} · ${defaultResource.skill_name}`
          : 'Capture key takeaways, questions to review, and track your study progress.'
      }
      maxWidthClass="max-w-xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={() => void handleSave()} disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Save Note'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {errorMsg && (
          <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
            {errorMsg}
          </div>
        )}

        <div>
          <label
            htmlFor="study-note-title"
            className="mb-1.5 block text-xs font-bold text-content-primary"
          >
            Note Title
          </label>
          <input
            id="study-note-title"
            type="text"
            value={title}
            maxLength={120}
            onChange={(e) => {
              setTitle(e.target.value)
              setErrorMsg(null)
            }}
            placeholder="e.g., Postman Environment Variables & Assertions"
            className="min-h-[42px] w-full rounded-xl border border-border-subtle bg-surface px-3.5 text-sm text-content-primary focus:border-[#174B3A] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="study-note-resource"
              className="mb-1.5 block text-xs font-bold text-content-primary"
            >
              Linked Resource (optional)
            </label>
            <select
              id="study-note-resource"
              value={resourceId}
              onChange={(e) => setResourceId(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-xs font-medium text-content-primary focus:border-[#174B3A] focus:outline-none"
            >
              <option value="">General Study Note</option>
              {resources.map((r) => (
                <option key={r.id} value={String(r.id)}>
                  {r.title} ({r.skill_name})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="study-note-progress"
              className="mb-1.5 block text-xs font-bold text-content-primary"
            >
              Study Progress
            </label>
            <select
              id="study-note-progress"
              value={progressTag}
              onChange={(e) => setProgressTag(e.target.value as StudyNoteProgressTag)}
              className="min-h-[42px] w-full rounded-xl border border-border-subtle bg-surface px-3 text-xs font-semibold text-content-primary focus:border-[#174B3A] focus:outline-none"
            >
              {PROGRESS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="study-note-content"
              className="text-xs font-bold text-content-primary"
            >
              Notes & Progress Reflections
            </label>
            <span className="text-[11px] font-medium text-content-muted">
              {content.length} / 5000
            </span>
          </div>
          <textarea
            id="study-note-content"
            rows={7}
            maxLength={5000}
            value={content}
            onChange={(e) => {
              setContent(e.target.value)
              setErrorMsg(null)
            }}
            placeholder="Write what you learned, tricky concepts to revisit, sample commands, or your next study step..."
            className="w-full resize-y rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-content-primary focus:border-[#174B3A] focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1">
            <label
              htmlFor="study-note-tags"
              className="mb-1.5 block text-xs font-bold text-content-primary"
            >
              Tags (comma-separated, up to 6)
            </label>
            <input
              id="study-note-tags"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="postman, revision, midterm"
              className="min-h-[40px] w-full rounded-xl border border-border-subtle bg-surface px-3.5 text-xs text-content-primary focus:border-[#174B3A] focus:outline-none"
            />
          </div>

          <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-border-subtle bg-surface-muted px-3.5 text-xs font-bold text-content-primary">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              className="h-4 w-4 accent-[#174B3A]"
            />
            <Pin className="h-3.5 w-3.5 text-[#174B3A] dark:text-[#83A98C]" />
            Pin note
          </label>
        </div>
      </div>
    </Modal>
  )
}

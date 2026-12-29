import { useCallback, useEffect, useState } from 'react'
import {
  BookOpen,
  CheckCircle2,
  NotebookPen,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { StudentShell } from '../../components/layout/StudentShell'
import { StudyNoteModal } from '../../components/notes/StudyNoteModal'
import { Button } from '../../components/ui/Button'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../services/apiClient'
import type {
  LearningResourceDTO,
  StudyNoteDTO,
  StudyNoteProgressTag,
  StudyNoteStatsDTO,
  StudyNotesResponseDTO,
} from '../../types/api'

const STATUS_META: Record<
  StudyNoteProgressTag,
  { label: string; badgeClass: string }
> = {
  learning: {
    label: 'Learning',
    badgeClass:
      'bg-[#E9DFFF] text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]',
  },
  practicing: {
    label: 'Practicing',
    badgeClass:
      'bg-[#B9C8FF]/55 text-[#242344] dark:bg-[#27335C] dark:text-[#E9DFFF]',
  },
  needs_review: {
    label: 'Needs Review',
    badgeClass:
      'bg-[#FFF0C2] text-[#7A5600] dark:bg-[#3D3522] dark:text-amber-200',
  },
  completed: {
    label: 'Completed',
    badgeClass:
      'bg-[#D9F4E8] text-[#175A3E] dark:bg-[#183A31] dark:text-emerald-200',
  },
}

const FILTER_OPTIONS: Array<{ value: 'all' | StudyNoteProgressTag; label: string }> = [
  { value: 'all', label: 'All Statuses' },
  { value: 'learning', label: 'Learning' },
  { value: 'practicing', label: 'Practicing' },
  { value: 'needs_review', label: 'Needs Review' },
  { value: 'completed', label: 'Completed' },
]

function formatNoteDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function NotesPage() {
  const { showToast } = useToast()
  const [notes, setNotes] = useState<StudyNoteDTO[]>([])
  const [stats, setStats] = useState<StudyNoteStatsDTO>({
    total_notes: 0,
    pinned_count: 0,
    learning_count: 0,
    practicing_count: 0,
    needs_review_count: 0,
    completed_count: 0,
    linked_resources_count: 0,
  })
  const [resources, setResources] = useState<LearningResourceDTO[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | StudyNoteProgressTag>('all')
  const [resourceFilter, setResourceFilter] = useState<string>('all')
  const [loading, setLoading] = useState(true)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingNote, setEditingNote] = useState<StudyNoteDTO | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)

  const loadData = useCallback(async () => {
    try {
      const [notesRes, resList] = await Promise.all([
        apiFetch<StudyNotesResponseDTO>('/notes'),
        apiFetch<LearningResourceDTO[]>('/resources'),
      ])
      setNotes(notesRes.notes)
      setStats(notesRes.stats)
      setResources(resList)
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to load study notes.',
        'error'
      )
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const reloadNotes = useCallback(async () => {
    try {
      const notesRes = await apiFetch<StudyNotesResponseDTO>('/notes')
      setNotes(notesRes.notes)
      setStats(notesRes.stats)
    } catch {
      // Keep current list on transient refresh failure
    }
  }, [])

  const handleOpenNew = () => {
    setEditingNote(null)
    setModalOpen(true)
  }

  const handleOpenEdit = (note: StudyNoteDTO) => {
    setEditingNote(note)
    setModalOpen(true)
  }

  const handleSaved = async () => {
    await reloadNotes()
  }

  const handleTogglePin = async (note: StudyNoteDTO) => {
    setBusyId(note.id)
    try {
      await apiFetch<StudyNoteDTO>(`/notes/${note.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: note.title,
          content: note.content,
          resource_id: note.resource_id,
          skill_id: note.skill_id,
          progress_tag: note.progress_tag,
          tags: note.tags,
          is_pinned: !note.is_pinned,
        }),
      })
      await reloadNotes()
      showToast(note.is_pinned ? 'Note unpinned.' : 'Note pinned to top.', 'info')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update pin.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (noteId: number) => {
    setBusyId(noteId)
    try {
      await apiFetch<{ ok: boolean }>(`/notes/${noteId}`, { method: 'DELETE' })
      setConfirmDeleteId(null)
      await reloadNotes()
      showToast('Study note deleted.', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete note.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  const visibleNotes = notes.filter((n) => {
    if (statusFilter !== 'all' && n.progress_tag !== statusFilter) return false
    if (resourceFilter !== 'all' && String(n.resource_id ?? '') !== resourceFilter) {
      return false
    }
    const needle = search.trim().toLowerCase()
    if (needle) {
      const hay = [
        n.title,
        n.content,
        n.resource_title ?? '',
        n.skill_name ?? '',
        ...n.tags,
      ]
        .join(' ')
        .toLowerCase()
      if (!hay.includes(needle)) return false
    }
    return true
  })

  return (
    <StudentShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-extrabold text-content-primary sm:text-3xl">
              Study Notes 📒
            </h1>
            <p className="mt-1 text-sm text-content-secondary">
              Save key takeaways, track what needs review, and keep a personal journal of your study progress.
            </p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={handleOpenNew}>
            New Note
          </Button>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="rounded-[18px] border border-border-subtle bg-surface p-4 shadow-card">
            <div className="flex items-center justify-between text-xs font-semibold text-content-secondary">
              <span>Total Notes</span>
              <NotebookPen className="h-4 w-4 text-[#6542C8] dark:text-[#D5C7FF]" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-content-primary">
              {stats.total_notes}
            </p>
          </div>
          <div className="rounded-[18px] border border-border-subtle bg-surface p-4 shadow-card">
            <div className="flex items-center justify-between text-xs font-semibold text-content-secondary">
              <span>Pinned Notes</span>
              <Pin className="h-4 w-4 text-[#6542C8] dark:text-[#D5C7FF]" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-content-primary">
              {stats.pinned_count}
            </p>
          </div>
          <div className="rounded-[18px] border border-border-subtle bg-surface p-4 shadow-card">
            <div className="flex items-center justify-between text-xs font-semibold text-content-secondary">
              <span>Practicing / Review</span>
              <BookOpen className="h-4 w-4 text-[#7A5600] dark:text-amber-300" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-content-primary">
              {stats.practicing_count + stats.needs_review_count}
            </p>
          </div>
          <div className="rounded-[18px] border border-border-subtle bg-surface p-4 shadow-card">
            <div className="flex items-center justify-between text-xs font-semibold text-content-secondary">
              <span>Completed Notes</span>
              <CheckCircle2 className="h-4 w-4 text-[#175A3E] dark:text-emerald-300" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-content-primary">
              {stats.completed_count}
            </p>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col gap-3 rounded-[18px] border border-border-subtle bg-surface p-4 shadow-card lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  statusFilter === opt.value
                    ? 'bg-[#6542C8] text-white'
                    : 'border border-border-subtle bg-surface-main text-content-secondary hover:bg-surface-muted'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              aria-label="Filter notes by learning resource"
              value={resourceFilter}
              onChange={(e) => setResourceFilter(e.target.value)}
              className="min-h-[40px] rounded-xl border border-border-subtle bg-surface-main px-3 text-xs font-semibold text-content-primary focus:border-[#6542C8] focus:outline-none"
            >
              <option value="all">All Resources</option>
              {resources.map((r) => (
                <option key={r.id} value={String(r.id)}>
                  {r.title}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-content-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes..."
                className="min-h-[40px] w-full rounded-xl border border-border-subtle bg-surface-main pl-9 pr-3 text-xs text-content-primary focus:border-[#6542C8] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Notes Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[1, 2].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-[18px] bg-surface-muted" />
            ))}
          </div>
        ) : visibleNotes.length === 0 ? (
          <div className="rounded-[18px] border border-dashed border-border-strong bg-surface p-10 text-center">
            <NotebookPen className="mx-auto h-9 w-9 text-[#6542C8] dark:text-[#D5C7FF]" />
            <h2 className="mt-3 text-base font-bold text-content-primary">
              {notes.length === 0 ? 'No study notes yet' : 'No notes match your filter'}
            </h2>
            <p className="mt-1 text-xs text-content-secondary">
              {notes.length === 0
                ? 'Write down key lessons, tricky questions, and study progress as you learn.'
                : 'Try clearing your search or selecting another status filter.'}
            </p>
            {notes.length === 0 && (
              <div className="mt-4">
                <Button leftIcon={<Plus className="h-4 w-4" />} onClick={handleOpenNew}>
                  Write Your First Note
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {visibleNotes.map((note) => {
              const meta = STATUS_META[note.progress_tag] ?? STATUS_META.learning
              const isConfirming = confirmDeleteId === note.id
              return (
                <article
                  key={note.id}
                  className={`flex flex-col justify-between rounded-[18px] border bg-surface p-5 shadow-card transition ${
                    note.is_pinned
                      ? 'border-[#6542C8]/60 ring-1 ring-[#6542C8]/20'
                      : 'border-border-subtle'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                          {note.is_pinned && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6542C8] dark:text-[#D5C7FF]">
                              <Pin className="h-3 w-3" /> Pinned
                            </span>
                          )}
                        </div>
                        <h2 className="mt-2 text-base font-bold text-content-primary">
                          {note.title}
                        </h2>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void handleTogglePin(note)}
                          disabled={busyId === note.id}
                          aria-label={note.is_pinned ? `Unpin ${note.title}` : `Pin ${note.title}`}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition ${
                            note.is_pinned
                              ? 'bg-[#E9DFFF] text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]'
                              : 'text-content-muted hover:bg-surface-muted hover:text-content-primary'
                          }`}
                        >
                          <Pin className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(note)}
                          disabled={busyId === note.id}
                          aria-label={`Edit ${note.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-content-muted transition hover:bg-surface-muted hover:text-content-primary"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteId(isConfirming ? null : note.id)
                          }
                          disabled={busyId === note.id}
                          aria-label={`Delete ${note.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-content-muted transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {(note.resource_title || note.skill_name) && (
                      <p className="mt-2 text-xs font-semibold text-[#6542C8] dark:text-[#D5C7FF]">
                        {note.resource_title ?? note.skill_name}
                        {note.resource_title && note.skill_name ? ` · ${note.skill_name}` : ''}
                      </p>
                    )}

                    <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-content-secondary">
                      {note.content}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2.5 border-t border-border-subtle pt-3">
                    {isConfirming && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs dark:border-red-900 dark:bg-red-950/50">
                        <span className="font-semibold text-red-700 dark:text-red-200">
                          Delete this note?
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="font-semibold text-content-secondary hover:text-content-primary"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={busyId === note.id}
                            onClick={() => void handleDelete(note.id)}
                            className="rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white hover:bg-red-700 disabled:opacity-60"
                          >
                            Confirm
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {note.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-surface-muted px-2 py-0.5 text-[10px] font-bold text-content-secondary"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                      <span className="text-[11px] text-content-muted">
                        Updated {formatNoteDate(note.updated_at)}
                      </span>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>

      <StudyNoteModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => void handleSaved()}
        resources={resources}
        initialNote={editingNote}
      />
    </StudentShell>
  )
}

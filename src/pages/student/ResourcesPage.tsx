import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, CheckCircle2, ClipboardCheck, ExternalLink, Info, NotebookPen, Search } from 'lucide-react'
import { StudentShell } from '../../components/layout/StudentShell'
import { StudyNoteModal } from '../../components/notes/StudyNoteModal'
import { ResourceQuizModal } from '../../components/resources/ResourceQuizModal'
import { ResourceQuizPerformancePanel } from '../../components/resources/ResourceQuizPerformancePanel'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch, safeExternalHref } from '../../services/apiClient'
import type {
  CareerRoleDTO,
  LearningResourceDTO,
  ResourceQuizPerformanceDTO,
  ResourceQuizSubmitResponseDTO,
} from '../../types/api'

export function ResourcesPage() {
  const { showToast } = useToast()
  const { refreshUser } = useAuth()
  const [resources, setResources] = useState<LearningResourceDTO[]>([])
  const [performance, setPerformance] = useState<ResourceQuizPerformanceDTO | null>(null)
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([])
  const [selectedCategory, setSelectedCategory] = useState<number | 'all'>('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [activeQuizResource, setActiveQuizResource] = useState<LearningResourceDTO | null>(null)
  const [activeNoteResource, setActiveNoteResource] = useState<LearningResourceDTO | null>(null)
  const [justVisitedId, setJustVisitedId] = useState<number | null>(null)

  const loadData = useCallback(async () => {
    try {
      const [resList, roleList, perf] = await Promise.all([
        apiFetch<LearningResourceDTO[]>('/resources'),
        apiFetch<CareerRoleDTO[]>('/roles'),
        apiFetch<ResourceQuizPerformanceDTO>('/resources/quiz-performance'),
      ])
      setResources(resList)
      setPerformance(perf)
      const qaRole = roleList.find((r) => r.slug === 'qa-engineer') || roleList[0]
      if (qaRole) {
        setCategories(qaRole.categories.map((c) => ({ id: c.id, name: c.name })))
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load learning resources.', 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const refreshPerformance = useCallback(async () => {
    try {
      const perf = await apiFetch<ResourceQuizPerformanceDTO>('/resources/quiz-performance')
      setPerformance(perf)
    } catch {
      // Ignore silent refresh error
    }
  }, [])

  const handleStatusChange = async (
    resource: LearningResourceDTO,
    nextStatus: 'not_started' | 'in_progress' | 'completed'
  ) => {
    const pct = nextStatus === 'completed' ? 100 : nextStatus === 'in_progress' ? 50 : 0
    try {
      const updated = await apiFetch<LearningResourceDTO>(`/resources/${resource.id}/progress`, {
        method: 'PUT',
        body: JSON.stringify({ progress_status: nextStatus, progress_pct: pct }),
      })
      setResources((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
      showToast('Self-reported resource status updated.', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status.', 'error')
    }
  }

  const handleVisitResource = async (resource: LearningResourceDTO) => {
    setJustVisitedId(resource.id)
    try {
      const updated = await apiFetch<LearningResourceDTO>(`/resources/${resource.id}/visit`, {
        method: 'POST',
      })
      setResources((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
      await refreshPerformance()
      showToast(`Studying "${resource.title}" — take the quiz when you're back!`, 'info')
    } catch {
      // Do not block opening external resource
    }
  }

  const handleQuizCompleted = async (payload: ResourceQuizSubmitResponseDTO) => {
    setResources((prev) =>
      prev.map((r) => (r.id === payload.resource.id ? payload.resource : r))
    )
    if (justVisitedId === payload.resource.id) {
      setJustVisitedId(null)
    }
    await Promise.all([refreshPerformance(), refreshUser()])
  }

  const handleRetakeByResourceId = (resourceId: number) => {
    const found = resources.find((r) => r.id === resourceId)
    if (found) setActiveQuizResource(found)
  }

  const handleCloseQuiz = useCallback(() => {
    setActiveQuizResource(null)
  }, [])

  const handleNoteSaved = (resourceId: number) => {
    setResources((prev) =>
      prev.map((r) =>
        r.id === resourceId ? { ...r, notes_count: (r.notes_count ?? 0) + 1 } : r
      )
    )
  }

  const filtered = resources.filter((r) => {
    const matchesCat = selectedCategory === 'all' || r.category_id === selectedCategory
    const needle = search.trim().toLowerCase()
    const matchesText =
      !needle ||
      r.title.toLowerCase().includes(needle) ||
      r.skill_name.toLowerCase().includes(needle) ||
      r.provider.toLowerCase().includes(needle) ||
      (r.description && r.description.toLowerCase().includes(needle))
    return matchesCat && matchesText
  })

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-extrabold text-content-primary sm:text-3xl">
              Learning Resources 📚
            </h1>
            <p className="mt-1 text-sm text-content-secondary">
              Study curated external resources, then take a quick quiz to verify knowledge and track your performance.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-content-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search resources, skills..."
                className="min-h-[44px] w-full rounded-full border border-border-subtle bg-surface pl-10 pr-4 text-xs text-content-primary focus:border-[#6542C8] focus:outline-none"
              />
            </div>
            <Link
              to="/notes"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border-strong bg-surface px-4 text-xs font-bold text-[#6542C8] transition hover:bg-[#E9DFFF]/50 dark:text-[#D5C7FF] dark:hover:bg-[#2F2957]"
            >
              <NotebookPen className="h-4 w-4" /> My Study Notes
            </Link>
          </div>
        </div>

        {/* Study & Quiz Performance Tracker */}
        {!loading && (
          <ResourceQuizPerformancePanel
            performance={performance}
            onRetakeByResourceId={handleRetakeByResourceId}
          />
        )}

        {/* External-Only Transparency Banner (Figma Page 07) */}
        <div className="flex items-start gap-2.5 rounded-2xl bg-[#B9C8FF]/45 p-3.5 text-xs font-medium text-[#242344] dark:bg-[#27335C] dark:text-[#E9DFFF]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            External study links open in a new tab. After studying, complete the resource quiz to record verified quiz scores, earn XP, and automatically sync matching roadmap activities.
          </p>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              selectedCategory === 'all'
                ? 'bg-[#6542C8] text-white'
                : 'border border-border-subtle bg-surface text-content-secondary hover:bg-surface-muted'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                selectedCategory === cat.id
                  ? 'bg-[#6542C8] text-white'
                  : 'border border-border-subtle bg-surface text-content-secondary hover:bg-surface-muted'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-[18px] bg-surface-muted" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-border-subtle bg-surface p-8 text-center text-sm text-content-muted">
            No learning resources match your current filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((res) => {
              const attempted = (res.quiz_attempts_count ?? 0) > 0
              const isJustVisited = justVisitedId === res.id
              const bestScore = res.best_quiz_score_pct ?? null
              const isMastered = bestScore !== null && bestScore >= 80
              const isPassed = Boolean(res.quiz_passed)

              return (
                <div
                  key={res.id}
                  className={`flex flex-col justify-between rounded-[18px] border bg-surface p-5 shadow-card transition ${
                    isJustVisited
                      ? 'border-[#6542C8] ring-2 ring-[#6542C8]/20'
                      : 'border-border-subtle'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                      <span className="rounded-full bg-[#E9DFFF] px-2.5 py-0.5 text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]">
                        {res.skill_name}
                      </span>
                      <span className="capitalize text-content-muted">
                        {res.resource_type.replace('_', ' ')}
                      </span>
                    </div>

                    <h2 className="mt-3 text-base font-bold text-content-primary">{res.title}</h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-content-secondary">
                      {res.description}
                    </p>
                    <p className="mt-2 text-[11px] font-semibold text-content-muted">
                      🌐 {res.provider} {res.estimated_duration ? `· ${res.estimated_duration}` : ''}
                    </p>

                    {/* Quiz Status Summary Pill */}
                    {attempted && bestScore !== null ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-surface-muted px-3 py-2 text-[11px] font-bold">
                        {isMastered ? (
                          <span className="inline-flex items-center gap-1 text-[#175A3E] dark:text-emerald-300">
                            <Award className="h-3.5 w-3.5" /> Mastered · Best {Math.round(bestScore)}%
                          </span>
                        ) : isPassed ? (
                          <span className="inline-flex items-center gap-1 text-[#6542C8] dark:text-[#D5C7FF]">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Passed · Best {Math.round(bestScore)}%
                          </span>
                        ) : (
                          <span className="text-[#7A5600] dark:text-amber-300">
                            Needs Review · Best {Math.round(bestScore)}%
                          </span>
                        )}
                        <span className="ml-auto text-[10px] font-semibold text-content-muted">
                          {res.quiz_attempts_count}{' '}
                          {res.quiz_attempts_count === 1 ? 'attempt' : 'attempts'}
                        </span>
                      </div>
                    ) : isJustVisited ? (
                      <div className="mt-3 rounded-xl bg-[#E9DFFF]/70 px-3 py-2 text-[11px] font-bold text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]">
                        Finished studying? Take the quick {res.quiz_question_count ?? 3}-question quiz below!
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-4 space-y-2.5 border-t border-border-subtle pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <select
                        aria-label={`Self-reported progress for ${res.title}`}
                        value={res.progress_status}
                        onChange={(e) =>
                          void handleStatusChange(
                            res,
                            e.target.value as 'not_started' | 'in_progress' | 'completed'
                          )
                        }
                        className="rounded-xl border border-border-subtle bg-surface-muted px-2.5 py-1.5 text-[11px] font-bold text-content-primary focus:border-[#6542C8] focus:outline-none"
                      >
                        <option value="not_started">Not started</option>
                        <option value="in_progress">In progress</option>
                        <option value="completed">Completed</option>
                      </select>

                      {safeExternalHref(res.external_url) ? (
                        <a
                          href={safeExternalHref(res.external_url) || undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => void handleVisitResource(res)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3 py-1.5 text-xs font-bold text-[#6542C8] hover:bg-[#E9DFFF]/50 dark:text-[#D5C7FF] dark:hover:bg-[#2F2957]"
                        >
                          Visit Resource <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <span className="text-[11px] text-content-muted">URL unavailable</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveQuizResource(res)}
                        aria-label={`${attempted ? 'Retake Quiz' : 'Take Quiz'} for ${res.title}`}
                        className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                          isJustVisited || !attempted
                            ? 'bg-[#6542C8] text-white hover:bg-[#5635B3]'
                            : 'bg-[#E9DFFF] text-[#6542C8] hover:bg-[#dcccff] dark:bg-[#2F2957] dark:text-[#D5C7FF] dark:hover:bg-[#3a3369]'
                        }`}
                      >
                        <ClipboardCheck className="h-4 w-4" />
                        {attempted
                          ? `Retake (${res.quiz_question_count ?? 3})`
                          : `Take Quiz (${res.quiz_question_count ?? 3})`}
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveNoteResource(res)}
                        aria-label={`Add or view notes for ${res.title}`}
                        className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1 rounded-xl border border-border-subtle bg-surface-main px-3 py-2 text-xs font-bold text-content-primary transition hover:border-[#6542C8]/50 hover:bg-[#E9DFFF]/40 dark:hover:bg-[#2F2957]"
                      >
                        <NotebookPen className="h-3.5 w-3.5 text-[#6542C8] dark:text-[#D5C7FF]" />
                        {(res.notes_count ?? 0) > 0 ? `Notes (${res.notes_count})` : 'Notes'}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <ResourceQuizModal
        resource={activeQuizResource}
        onClose={handleCloseQuiz}
        onCompleted={(payload) => void handleQuizCompleted(payload)}
      />

      <StudyNoteModal
        isOpen={Boolean(activeNoteResource)}
        onClose={() => setActiveNoteResource(null)}
        onSaved={(saved) => {
          if (saved.resource_id !== null) handleNoteSaved(saved.resource_id)
        }}
        resources={resources}
        defaultResource={activeNoteResource}
      />
    </StudentShell>
  )
}

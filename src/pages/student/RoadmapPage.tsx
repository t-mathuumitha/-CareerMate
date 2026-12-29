import { useCallback, useMemo, useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  ExternalLink,
  FileSearch,
  Flag,
  Layers,
  ListChecks,
  Lock,
  MessageSquareText,
  NotebookPen,
  PlayCircle,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react'
import { StudentShell } from '../../components/layout/StudentShell'
import { Button, MetricCard, Modal, ProgressBar } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch, safeExternalHref } from '../../services/apiClient'
import type {
  LearningRoadmapDTO,
  MockInterviewRoadmapInsightsDTO,
  ResumeRoadmapInsightsDTO,
  RoadmapActivityDTO,
} from '../../types/api'

type StageFilter = 'all' | 'in_progress' | 'not_started' | 'completed'

function getPhaseBadgeClasses(phaseOrder?: number): string {
  if (phaseOrder === 1) {
    return 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
  }
  if (phaseOrder === 2) {
    return 'bg-[#FFF0C2] text-[#7A5900] dark:bg-[#3D3522] dark:text-[#FFF0C2]'
  }
  if (phaseOrder === 3) {
    return 'bg-[#B9C8FF]/60 text-[#22347A] dark:bg-[#27335C] dark:text-[#CFE0FF]'
  }
  return 'bg-[#D9F4E8] text-[#175A3E] dark:bg-[#183A31] dark:text-emerald-200'
}

export function RoadmapPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { refreshUser } = useAuth()
  const { showToast } = useToast()

  const [roadmap, setRoadmap] = useState<LearningRoadmapDTO | null>(null)
  const [resumeInsights, setResumeInsights] = useState<ResumeRoadmapInsightsDTO | null>(null)
  const [interviewInsights, setInterviewInsights] = useState<MockInterviewRoadmapInsightsDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [regenerating, setRegenerating] = useState(false)
  const [filter, setFilter] = useState<StageFilter>('all')
  const [togglingTaskKey, setTogglingTaskKey] = useState<string | null>(null)

  const [activeModalItem, setActiveModalItem] = useState<RoadmapActivityDTO | null>(null)
  const [modalStatus, setModalStatus] = useState<'not_started' | 'in_progress' | 'completed'>('in_progress')
  const [modalPct, setModalPct] = useState(50)
  const [modalTaskIds, setModalTaskIds] = useState<string[]>([])
  const [modalNotes, setModalNotes] = useState('')
  const [savingProgress, setSavingProgress] = useState(false)

  const loadRoadmap = useCallback(async () => {
    try {
      const res = await apiFetch<LearningRoadmapDTO>('/roadmap/current')
      setRoadmap(res)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load roadmap.', 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    void loadRoadmap()
    apiFetch<ResumeRoadmapInsightsDTO>('/resume/roadmap-insights')
      .then((res) => setResumeInsights(res))
      .catch(() => {
        // Non-blocking complementary feature
      })
    apiFetch<MockInterviewRoadmapInsightsDTO>('/interviews/roadmap-insights')
      .then((res) => setInterviewInsights(res))
      .catch(() => {
        // Non-blocking complementary feature
      })
  }, [loadRoadmap])

  useEffect(() => {
    const stageParam = searchParams.get('stage')
    if (!stageParam || !roadmap || !/^\d+$/.test(stageParam)) return
    const timer = setTimeout(() => {
      const el = document.getElementById(`roadmap-stage-${stageParam}`)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 150)
    return () => clearTimeout(timer)
  }, [searchParams, roadmap])

  const openProgressEditor = (item: RoadmapActivityDTO) => {
    setActiveModalItem(item)
    const status = (item.progress_status as 'not_started' | 'in_progress' | 'completed') || 'not_started'
    setModalStatus(status === 'not_started' ? 'in_progress' : status)
    setModalPct(status === 'not_started' ? 25 : item.progress_pct)
    setModalTaskIds(item.completed_task_ids ? [...item.completed_task_ids] : [])
    setModalNotes(item.student_notes || '')
  }

  const handleQuickToggleTask = async (stage: RoadmapActivityDTO, taskId: string) => {
    const tasks = stage.practical_tasks ?? []
    const currentIds = new Set(stage.completed_task_ids ?? [])
    if (currentIds.has(taskId)) {
      currentIds.delete(taskId)
    } else {
      currentIds.add(taskId)
    }
    const nextIds = Array.from(currentIds)
    const allDone = tasks.length > 0 && nextIds.length === tasks.length
    const nextStatus: 'not_started' | 'in_progress' | 'completed' = allDone
      ? 'completed'
      : nextIds.length > 0
        ? 'in_progress'
        : stage.progress_status === 'completed'
          ? 'in_progress'
          : 'not_started'
    const nextPct =
      nextStatus === 'completed'
        ? 100
        : nextStatus === 'not_started'
          ? 0
          : tasks.length > 0
            ? Math.max(15, Math.min(95, Math.round((nextIds.length / tasks.length) * 100)))
            : Math.max(20, stage.progress_pct)

    const key = `${stage.id}:${taskId}`
    setTogglingTaskKey(key)
    try {
      await apiFetch<RoadmapActivityDTO>(`/roadmap/activities/${stage.id}/progress`, {
        method: 'PATCH',
        body: JSON.stringify({
          progress_status: nextStatus,
          progress_pct: nextPct,
          completed_task_ids: nextIds,
        }),
      })
      await Promise.all([loadRoadmap(), refreshUser()])
      if (allDone && stage.progress_status !== 'completed') {
        showToast(`Stage completed! +${stage.xp_reward} XP`, 'success')
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save task progress.', 'error')
    } finally {
      setTogglingTaskKey(null)
    }
  }

  const handleModalTaskToggle = (taskId: string, totalTasks: number) => {
    setModalTaskIds((prev) => {
      const exists = prev.includes(taskId)
      const next = exists ? prev.filter((id) => id !== taskId) : [...prev, taskId]
      if (totalTasks > 0) {
        if (next.length === totalTasks) {
          setModalStatus('completed')
          setModalPct(100)
        } else if (next.length > 0) {
          setModalStatus('in_progress')
          setModalPct(Math.max(15, Math.min(95, Math.round((next.length / totalTasks) * 100))))
        }
      }
      return next
    })
  }

  const handleSaveProgress = async () => {
    if (!activeModalItem) return
    setSavingProgress(true)
    try {
      const finalPct = modalStatus === 'completed' ? 100 : modalStatus === 'not_started' ? 0 : modalPct
      await apiFetch<RoadmapActivityDTO>(`/roadmap/activities/${activeModalItem.id}/progress`, {
        method: 'PUT',
        body: JSON.stringify({
          progress_status: modalStatus,
          progress_pct: finalPct,
          completed_task_ids:
            modalStatus === 'completed'
              ? (activeModalItem.practical_tasks ?? []).map((t) => t.id)
              : modalStatus === 'not_started'
                ? []
                : modalTaskIds,
          student_notes: modalNotes.trim() || null,
        }),
      })
      await Promise.all([loadRoadmap(), refreshUser()])
      setActiveModalItem(null)
      showToast(
        modalStatus === 'completed'
          ? 'Stage marked completed and saved.'
          : 'Learning progress and reflection notes saved.',
        'success'
      )
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update progress.', 'error')
    } finally {
      setSavingProgress(false)
    }
  }

  const handleRegenerate = async () => {
    setRegenerating(true)
    try {
      const updated = await apiFetch<LearningRoadmapDTO>('/roadmap/generate', { method: 'POST' })
      setRoadmap(updated)
      showToast(
        'Roadmap updated from your latest assessment. Previous progress and notes were preserved.',
        'success'
      )
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to refresh roadmap.', 'error')
    } finally {
      setRegenerating(false)
    }
  }

  const filteredActivities = useMemo(() => {
    if (!roadmap) return []
    if (filter === 'all') return roadmap.activities
    return roadmap.activities.filter((act) => act.progress_status === filter)
  }, [roadmap, filter])

  if (loading || !roadmap) {
    return (
      <StudentShell>
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-[20px] bg-surface-muted" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-[18px] bg-surface-muted" />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-[22px] bg-surface-muted" />
        </div>
      </StudentShell>
    )
  }

  const hasEvidence = roadmap.has_assessment_evidence !== false && roadmap.activities.length > 0

  if (!hasEvidence) {
    return (
      <StudentShell>
        <div className="space-y-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-extrabold text-content-primary sm:text-3xl">
                Personalized Career Roadmap
              </h1>
              <p className="mt-1 text-sm text-content-secondary">
                Target role: <span className="font-bold text-content-primary">{roadmap.career_role_title}</span>
              </p>
            </div>
            <Button
              variant="secondary"
              leftIcon={<BookOpen className="h-4 w-4" />}
              onClick={() => navigate('/resources')}
            >
              Browse Resources
            </Button>
          </div>

          <div className="rounded-[24px] border border-border-subtle bg-surface p-8 text-center shadow-card sm:p-12">
            <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E9DFFF] text-[#6542C8] dark:bg-[#2F2957] dark:text-[#C5B3FF]">
              <Compass className="h-8 w-8" />
            </span>
            <h2 className="mt-5 text-xl font-extrabold text-content-primary sm:text-2xl">
              Complete Your Assessment to Unlock Personalization
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-content-secondary">
              CareerMate builds your <span className="font-semibold text-content-primary">{roadmap.career_role_title}</span> roadmap directly from your assessed proficiency levels, Industry Skill Match, and Skill Gap Analysis—never from generic or placeholder stages.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button
                leftIcon={<ClipboardCheck className="h-4 w-4" />}
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => navigate('/assessment')}
              >
                Start Career Assessment
              </Button>
              <Button variant="secondary" onClick={() => navigate('/career-role')}>
                Review Career Goal
              </Button>
            </div>
          </div>
        </div>
      </StudentShell>
    )
  }

  const totalSkills = roadmap.total_skills ?? roadmap.activities.length
  const completedSkills =
    roadmap.completed_skills ??
    roadmap.activities.filter((a) => a.progress_status === 'completed').length
  const inProgressSkills =
    roadmap.in_progress_skills ??
    roadmap.activities.filter((a) => a.progress_status === 'in_progress').length
  const remainingSkills =
    roadmap.remaining_skills ??
    roadmap.activities.filter((a) => a.progress_status === 'not_started').length

  const continueActivity =
    roadmap.activities.find((a) => a.id === roadmap.continue_activity_id) ??
    roadmap.activities.find((a) => a.progress_status === 'in_progress') ??
    roadmap.activities.find((a) => a.progress_status === 'not_started') ??
    null

  const scrollToStage = (stageId: number) => {
    setFilter('all')
    requestAnimationFrame(() => {
      const el = document.getElementById(`roadmap-stage-${stageId}`)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }

  const filterTabs: Array<{ key: StageFilter; label: string; count: number }> = [
    { key: 'all', label: 'All Stages', count: totalSkills },
    { key: 'in_progress', label: 'In Progress', count: inProgressSkills },
    { key: 'not_started', label: 'Remaining', count: remainingSkills },
    { key: 'completed', label: 'Completed', count: completedSkills },
  ]

  return (
    <StudentShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#E9DFFF] px-3 py-0.5 text-[11px] font-bold text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]">
                {roadmap.career_role_title}
              </span>
              <span className="rounded-full bg-surface-muted px-3 py-0.5 text-[11px] font-semibold text-content-secondary">
                {roadmap.current_learning_level}
              </span>
            </div>
            <h1 className="mt-1.5 text-2xl font-extrabold text-content-primary sm:text-3xl">
              {roadmap.title}
            </h1>
            <p className="mt-1 text-sm text-content-secondary">
              Sequenced from your skill gaps, industry demand weights, and foundational readiness.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="secondary"
              leftIcon={<RefreshCw className={`h-4 w-4 ${regenerating ? 'animate-spin' : ''}`} />}
              onClick={handleRegenerate}
              disabled={regenerating}
            >
              {regenerating ? 'Refreshing...' : 'Refresh Roadmap'}
            </Button>
            <Button
              variant="secondary"
              leftIcon={<Target className="h-4 w-4" />}
              onClick={() => navigate('/skill-gap')}
            >
              Skill Gap
            </Button>
            <Button leftIcon={<BookOpen className="h-4 w-4" />} onClick={() => navigate('/resources')}>
              Resources
            </Button>
          </div>
        </div>

        {/* Out-of-Sync Banner when new assessment was submitted */}
        {roadmap.needs_refresh && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-[18px] border border-[#6542C8]/30 bg-[#E9DFFF]/70 p-4 sm:flex-row sm:items-center dark:border-[#9B7AEA]/40 dark:bg-[#2F2957]/70">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#6542C8] dark:text-[#C5B3FF]" />
              <div>
                <p className="text-sm font-bold text-content-primary">
                  Newer assessment results are available
                </p>
                <p className="text-xs text-content-secondary">
                  Refresh your roadmap to update priorities and proficiency gaps without losing completed tasks or notes.
                </p>
              </div>
            </div>
            <Button size="sm" onClick={handleRegenerate} disabled={regenerating}>
              Update Priorities
            </Button>
          </div>
        )}

        {/* Non-destructive read-only Resume Insights Banner */}
        {resumeInsights?.has_resume_analysis && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-[18px] border border-border-subtle bg-surface p-4 shadow-card sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E9DFFF] text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]">
                <FileSearch className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-content-primary">
                  Resume Analysis Insights Available ({resumeInsights.skills_match_pct?.toFixed(0)}% CV skills match)
                </p>
                <p className="text-[11px] text-content-secondary">
                  Read-only badges below show which skills are missing or need stronger proof in {resumeInsights.resume_filename || 'your resume'}. Your roadmap completion and assessment scores remain unchanged.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="secondary"
              className="shrink-0 whitespace-nowrap"
              onClick={() => navigate('/resume-analyzer')}
            >
              View Report
            </Button>
          </div>
        )}

        {/* Non-destructive read-only Mock Interview Insights Banner */}
        {interviewInsights?.has_interview_insights && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-[18px] border border-border-subtle bg-surface p-4 shadow-card sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#B9C8FF]/55 text-[#22347A] dark:bg-[#27335C] dark:text-[#CFE0FF]">
                <MessageSquareText className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-content-primary">
                  Mock Interview Insights Available (
                  {interviewInsights.overall_score !== null
                    ? `${interviewInsights.overall_score.toFixed(0)}/100 interview score`
                    : 'completed session'}
                  )
                </p>
                <p className="text-[11px] text-content-secondary">
                  Read-only badges highlight skills to practice speaking through in your next interview. Your roadmap progress and assessment scores are unchanged.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="secondary"
              className="shrink-0 whitespace-nowrap"
              onClick={() => navigate('/mock-interview')}
            >
              Practice Again
            </Button>
          </div>
        )}

        {/* 5 Requested KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
          <MetricCard
            title="Total Required Skills"
            value={totalSkills}
            subtitle="Personalized stages"
            icon={<Layers className="h-5 w-5" />}
            accent="lavender"
          />
          <MetricCard
            title="Completed Skills"
            value={completedSkills}
            subtitle="Finished & saved"
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="mint"
          />
          <MetricCard
            title="In Progress"
            value={inProgressSkills}
            subtitle="Currently learning"
            icon={<Clock className="h-5 w-5" />}
            accent="yellow"
          />
          <MetricCard
            title="Remaining Skills"
            value={remainingSkills}
            subtitle="Ready to start"
            icon={<Flag className="h-5 w-5" />}
            accent="blue"
          />
          <div className="col-span-2 lg:col-span-1">
            <MetricCard
              title="Overall Completion"
              value={`${roadmap.overall_progress_pct.toFixed(0)}%`}
              subtitle={
                roadmap.career_readiness_score != null
                  ? `Readiness: ${roadmap.career_readiness_score.toFixed(0)}/100`
                  : 'Across all stages'
              }
              icon={<Sparkles className="h-5 w-5" />}
              accent="lavender"
            />
          </div>
        </div>

        {/* Hero Progress & Continue Learning Strip */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-[18px] bg-gradient-to-br from-[#6542C8] to-[#5233AA] p-5 text-white shadow-card lg:col-span-5">
            <p className="text-xs font-semibold text-[#E9DFFF]">Career Readiness Snapshot</p>
            <h2 className="mt-1 text-lg font-extrabold">
              Level {roadmap.current_level} · {roadmap.current_learning_level}
            </h2>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full rounded-full bg-white transition-all"
                style={{ width: `${Math.min(100, roadmap.overall_progress_pct)}%` }}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#E9DFFF]">
              <span>{roadmap.total_xp.toLocaleString()} XP total</span>
              <span>{roadmap.streak_days}-day streak</span>
              <span>{roadmap.badges.length} badges</span>
              {roadmap.industry_skill_match_pct != null && (
                <span>Match: {roadmap.industry_skill_match_pct.toFixed(0)}%</span>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card sm:flex-row sm:items-center lg:col-span-7">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-wide text-[#6542C8] dark:text-[#B49BFF]">
                {continueActivity ? 'Continue Where You Stopped' : 'All Roadmap Stages Completed'}
              </p>
              {continueActivity ? (
                <>
                  <h3 className="mt-1 truncate text-base font-extrabold text-content-primary">
                    Stage {continueActivity.stage_order}: {continueActivity.skill_name}
                  </h3>
                  <p className="mt-1 text-xs text-content-secondary">
                    {continueActivity.phase_label || 'Priority Skill'} ·{' '}
                    {continueActivity.progress_status === 'in_progress'
                      ? `${continueActivity.progress_pct}% completed`
                      : 'Not started yet'}
                    {continueActivity.current_score_pct != null
                      ? ` · Assessed ${continueActivity.current_score_pct}% → Target ${continueActivity.target_score_pct ?? 75}%`
                      : ''}
                  </p>
                </>
              ) : (
                <p className="mt-1 text-sm text-content-secondary">
                  Excellent progress! Retake an assessment to measure your updated Industry Skill Match and Career Readiness Score.
                </p>
              )}
            </div>
            {continueActivity ? (
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => scrollToStage(continueActivity.id)}
                >
                  Jump to Stage
                </Button>
                <Button
                  size="sm"
                  leftIcon={<PlayCircle className="h-4 w-4" />}
                  onClick={() => openProgressEditor(continueActivity)}
                >
                  {continueActivity.progress_status === 'in_progress' ? 'Resume Stage' : 'Start Stage'}
                </Button>
              </div>
            ) : (
              <Button size="sm" onClick={() => navigate('/assessment')}>
                Retake Assessment
              </Button>
            )}
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter roadmap stages">
            {filterTabs.map((tab) => {
              const active = filter === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-[#6542C8] text-white shadow-sm'
                      : 'border border-border-subtle bg-surface text-content-secondary hover:border-border-strong'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              )
            })}
          </div>
          {roadmap.last_refreshed_at && (
            <p className="text-xs text-content-muted">
              Updated {new Date(roadmap.last_refreshed_at).toLocaleDateString()}
            </p>
          )}
        </div>

        {/* Connected Learning Stages Timeline */}
        {filteredActivities.length === 0 ? (
          <div className="rounded-[18px] border border-border-subtle bg-surface p-8 text-center shadow-card">
            <p className="text-sm font-bold text-content-primary">No stages match this filter yet.</p>
            <Button variant="secondary" size="sm" className="mt-3" onClick={() => setFilter('all')}>
              Show All Stages
            </Button>
          </div>
        ) : (
          <div className="relative space-y-5 pl-1 sm:pl-3">
            {filteredActivities.map((stage, idx) => {
              const isDone = stage.progress_status === 'completed'
              const isProgress = stage.progress_status === 'in_progress'
              const isLast = idx === filteredActivities.length - 1
              const tasks = stage.practical_tasks ?? []
              const checkedIds = new Set(stage.completed_task_ids ?? [])
              const learningSteps = stage.learning_activities ?? []
              const externalUrl = stage.primary_resource
                ? safeExternalHref(stage.primary_resource.external_url)
                : null

              return (
                <div
                  key={stage.id}
                  id={`roadmap-stage-${stage.id}`}
                  className="relative flex gap-3 sm:gap-5"
                >
                  {/* Vertical Timeline Node */}
                  <div className="hidden flex-col items-center sm:flex">
                    <span
                      className={`z-10 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 ${
                        isDone
                          ? 'border-emerald-500 bg-[#D9F4E8] text-[#175A3E]'
                          : isProgress
                            ? 'border-[#6542C8] bg-[#E9DFFF] text-[#6542C8]'
                            : isLast
                              ? 'border-border-strong bg-surface text-[#6542C8]'
                              : 'border-border-subtle bg-surface-muted text-content-muted'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : isProgress ? (
                        <Clock className="h-5 w-5" />
                      ) : isLast ? (
                        <Flag className="h-4 w-4" />
                      ) : (
                        <Lock className="h-4 w-4" />
                      )}
                    </span>
                    {!isLast && <div className="mt-1 h-full w-0.5 bg-border-subtle" />}
                  </div>

                  {/* Stage Card */}
                  <article
                    className={`min-w-0 flex-1 rounded-[18px] border p-5 shadow-card ${
                      isProgress
                        ? 'border-2 border-[#6542C8] bg-surface dark:border-[#9B7AEA]'
                        : 'border-border-subtle bg-surface'
                    }`}
                  >
                    {/* Top badges row */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#E9DFFF] px-2.5 py-0.5 text-[11px] font-bold text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]">
                          Stage {stage.stage_order}
                        </span>
                        {stage.phase_label && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getPhaseBadgeClasses(stage.phase_order)}`}
                          >
                            {stage.phase_label}
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            isDone
                              ? 'bg-[#D9F4E8] text-[#175A3E] dark:bg-[#183A31] dark:text-emerald-200'
                              : isProgress
                                ? 'bg-[#E9DFFF] text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]'
                                : 'bg-surface-muted text-content-muted'
                          }`}
                        >
                          {isDone
                            ? 'Completed'
                            : isProgress
                              ? `In progress (${stage.progress_pct}%)`
                              : 'Not started'}
                        </span>
                        <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-semibold capitalize text-content-secondary">
                          {stage.priority_level} priority
                        </span>
                        {(() => {
                          const flag = resumeInsights?.skill_flags?.[String(stage.skill_id)]
                          if (!flag || flag.match_status === 'matching') return null
                          const meta =
                            flag.match_status === 'missing'
                              ? {
                                  label: 'Missing on CV',
                                  cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200',
                                }
                              : flag.match_status === 'needs_evidence'
                                ? {
                                    label: 'Needs CV Evidence',
                                    cls: 'bg-[#FFF0C2] text-[#7A5900] dark:bg-[#3D3522] dark:text-[#FFF0C2]',
                                  }
                                : {
                                    label: 'Partial on CV',
                                    cls: 'bg-[#B9C8FF]/60 text-[#22347A] dark:bg-[#27335C] dark:text-[#CFE0FF]',
                                  }
                          return (
                            <span
                              title={flag.guidance}
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.cls}`}
                            >
                              {meta.label}
                            </span>
                          )
                        })()}
                        {(() => {
                          const iFlag = interviewInsights?.skill_flags?.[String(stage.skill_id)]
                          if (!iFlag || iFlag.interview_status === 'demonstrated') return null
                          return (
                            <span
                              title={iFlag.guidance}
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                iFlag.interview_status === 'needs_practice'
                                  ? 'bg-[#B9C8FF]/65 text-[#22347A] dark:bg-[#27335C] dark:text-[#CFE0FF]'
                                  : 'bg-surface-muted text-content-secondary'
                              }`}
                            >
                              {iFlag.interview_status === 'needs_practice'
                                ? 'Practice in Interview'
                                : 'Developing in Interview'}
                            </span>
                          )
                        })()}
                      </div>
                      <div className="flex items-center gap-2.5 text-xs font-bold text-[#6542C8] dark:text-[#B49BFF]">
                        {stage.estimated_hours != null && (
                          <span className="font-medium text-content-muted">
                            ~{stage.estimated_hours} hrs
                          </span>
                        )}
                        <span>+{stage.xp_reward} XP</span>
                      </div>
                    </div>

                    {/* Skill title & numeric proficiency */}
                    <div className="mt-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                      <div>
                        <h3 className="text-base font-extrabold text-content-primary sm:text-lg">
                          {stage.skill_name}
                        </h3>
                        <p className="text-xs text-content-muted">
                          {stage.category_name} · Resource/Focus: {stage.title}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2 text-xs">
                        <span className="rounded-lg bg-surface-muted px-2.5 py-1 font-semibold text-content-secondary">
                          Current:{' '}
                          <strong className="text-content-primary">
                            {stage.current_score_pct != null
                              ? `${stage.current_score_pct}%`
                              : 'Unassessed'}
                          </strong>
                        </span>
                        <span className="rounded-lg bg-[#E9DFFF]/70 px-2.5 py-1 font-semibold text-[#5233AA] dark:bg-[#2F2957] dark:text-[#D5C7FF]">
                          Target:{' '}
                          <strong>
                            {stage.target_score_pct != null
                              ? `${stage.target_score_pct}%`
                              : stage.target_competency}
                          </strong>
                        </span>
                        {stage.gap_value != null && stage.gap_value > 0 && (
                          <span className="rounded-lg bg-[#FFF0C2] px-2.5 py-1 font-bold text-[#7A5900] dark:bg-[#3D3522] dark:text-[#FFF0C2]">
                            Gap: {stage.gap_value}%
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Why this skill matters */}
                    <div className="mt-3 rounded-xl bg-surface-muted/60 p-3 text-xs leading-relaxed text-content-secondary">
                      <span className="font-bold text-content-primary">Why this matters: </span>
                      {stage.why_important || stage.rationale || stage.recommended_activity}
                    </div>

                    {/* Recommended activities & Practical tasks grid */}
                    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                      {learningSteps.length > 0 && (
                        <div>
                          <p className="text-xs font-bold text-content-primary">
                            Recommended Learning Activities
                          </p>
                          <ul className="mt-2 space-y-1.5 text-xs text-content-secondary">
                            {learningSteps.map((step, sIdx) => (
                              <li key={sIdx} className="flex items-start gap-2">
                                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6542C8]" />
                                <span>{step}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {tasks.length > 0 && (
                        <div>
                          <p className="flex items-center gap-1.5 text-xs font-bold text-content-primary">
                            <ListChecks className="h-3.5 w-3.5 text-[#6542C8] dark:text-[#B49BFF]" />
                            Practical Tasks ({tasks.filter((t) => checkedIds.has(t.id)).length}/{tasks.length})
                          </p>
                          <ul className="mt-2 space-y-2">
                            {tasks.map((task) => {
                              const checked = checkedIds.has(task.id)
                              const busy = togglingTaskKey === `${stage.id}:${task.id}`
                              return (
                                <li key={task.id}>
                                  <label className="flex cursor-pointer items-start gap-2 text-xs text-content-secondary">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      disabled={busy}
                                      onChange={() => void handleQuickToggleTask(stage, task.id)}
                                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-border-strong accent-[#6542C8]"
                                    />
                                    <span className={checked ? 'line-through opacity-75' : ''}>
                                      {task.label}
                                    </span>
                                  </label>
                                </li>
                              )
                            })}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Saved self-reflection note preview */}
                    {stage.student_notes && (
                      <div className="mt-3 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs text-content-secondary">
                        <span className="font-bold text-content-primary">Reflection note: </span>
                        {stage.student_notes}
                      </div>
                    )}

                    {/* Progress bar */}
                    <div className="mt-4">
                      <ProgressBar
                        value={stage.progress_pct}
                        tone={isDone ? 'mint' : 'purple'}
                        ariaLabel={`${stage.skill_name} progress`}
                      />
                    </div>

                    {/* Footer actions */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        {stage.primary_resource && externalUrl ? (
                          <a
                            href={externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-semibold text-[#6542C8] hover:underline dark:text-[#B49BFF]"
                          >
                            {stage.primary_resource.title}
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          <span className="text-content-muted">
                            Self-guided {roadmap.career_role_title} milestone
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => navigate('/notes')}
                          className="inline-flex items-center gap-1 font-semibold text-content-secondary hover:text-[#6542C8] dark:hover:text-[#B49BFF]"
                        >
                          <NotebookPen className="h-3.5 w-3.5" />
                          Notes{(stage.linked_notes_count ?? 0) > 0 ? ` (${stage.linked_notes_count})` : ''}
                        </button>
                      </div>

                      <Button
                        size="sm"
                        variant={isDone ? 'secondary' : 'primary'}
                        onClick={() => openProgressEditor(stage)}
                      >
                        {isDone
                          ? 'Update Notes / Status'
                          : isProgress
                            ? 'Continue Learning'
                            : 'Start Activity'}
                      </Button>
                    </div>
                  </article>
                </div>
              )
            })}
          </div>
        )}

        {/* Self-reported disclaimer banner */}
        <div className="rounded-[18px] border border-amber-300/60 bg-[#FFF0C2] p-4 text-xs font-medium text-[#7A5900] dark:border-amber-600/40 dark:bg-[#3D3522] dark:text-[#FFF0C2]">
          <p className="font-bold">Complete your roadmap stages to build your {roadmap.career_role_title} readiness</p>
          <p className="mt-1">{roadmap.self_reported_disclaimer}</p>
        </div>
      </div>

      {/* Progress & Self-Reflection Modal */}
      <Modal
        isOpen={Boolean(activeModalItem)}
        onClose={() => setActiveModalItem(null)}
        title={activeModalItem ? `Update Progress: ${activeModalItem.skill_name}` : 'Update Progress'}
        subtitle={
          activeModalItem
            ? `${activeModalItem.phase_label ?? 'Personalized Stage'} · Self-reported completion`
            : 'Update your learning status and reflection notes.'
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setActiveModalItem(null)}>
              Cancel
            </Button>
            <Button type="submit" form="roadmap-progress-form" disabled={savingProgress}>
              {savingProgress ? 'Saving...' : 'Save Progress'}
            </Button>
          </>
        }
      >
        <form
          id="roadmap-progress-form"
          onSubmit={(e) => {
            e.preventDefault()
            void handleSaveProgress()
          }}
          className="space-y-4"
        >
          <div>
            <p className="mb-2 text-xs font-bold text-content-primary">Activity Status</p>
            <div className="grid grid-cols-3 gap-2">
              {(['not_started', 'in_progress', 'completed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setModalStatus(st)
                    if (st === 'completed') {
                      setModalPct(100)
                      setModalTaskIds((activeModalItem?.practical_tasks ?? []).map((t) => t.id))
                    }
                    if (st === 'not_started') {
                      setModalPct(0)
                      setModalTaskIds([])
                    }
                    if (st === 'in_progress' && (modalPct === 0 || modalPct === 100)) {
                      setModalPct(40)
                    }
                  }}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold capitalize transition ${
                    modalStatus === st
                      ? 'border-[#6542C8] bg-[#E9DFFF] text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]'
                      : 'border-border-subtle bg-surface text-content-secondary'
                  }`}
                >
                  {st.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {modalStatus === 'in_progress' && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-content-primary">
                <span>Completion percentage</span>
                <span>{modalPct}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={95}
                step={5}
                value={modalPct}
                aria-label="Completion percentage"
                onChange={(e) => setModalPct(Number(e.target.value))}
                className="w-full accent-[#6542C8]"
              />
            </div>
          )}

          {activeModalItem?.practical_tasks && activeModalItem.practical_tasks.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-bold text-content-primary">Practical Tasks</p>
              <div className="space-y-2 rounded-xl border border-border-subtle bg-surface-muted/40 p-3">
                {activeModalItem.practical_tasks.map((task) => {
                  const checked = modalTaskIds.includes(task.id)
                  return (
                    <label
                      key={task.id}
                      className="flex cursor-pointer items-start gap-2 text-xs text-content-secondary"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          handleModalTaskToggle(task.id, activeModalItem.practical_tasks?.length ?? 0)
                        }
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-border-strong accent-[#6542C8]"
                      />
                      <span className={checked ? 'line-through opacity-75' : ''}>{task.label}</span>
                    </label>
                  )
                })}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="roadmap-reflection-notes"
              className="text-xs font-bold text-content-primary"
            >
              Self-reflection notes
            </label>
            <textarea
              id="roadmap-reflection-notes"
              rows={3}
              value={modalNotes}
              onChange={(e) => setModalNotes(e.target.value)}
              placeholder="Write what you learned, tricky concepts, or next exercises to practice..."
              className="mt-1.5 w-full rounded-xl border border-border-subtle bg-surface p-3 text-xs text-content-primary focus:border-[#6542C8] focus:outline-none"
            />
          </div>
        </form>
      </Modal>
    </StudentShell>
  )
}

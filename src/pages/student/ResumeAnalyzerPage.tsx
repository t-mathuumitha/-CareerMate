import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileSearch,
  FileText,
  Map,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { StudentShell } from '../../components/layout/StudentShell'
import { ResumeHistoryPanel } from '../../components/resume/ResumeHistoryPanel'
import { ResumeScoreBreakdown } from '../../components/resume/ResumeScoreBreakdown'
import { ResumeSkillMatchPanel } from '../../components/resume/ResumeSkillMatchPanel'
import { ResumeSuggestionsPanel } from '../../components/resume/ResumeSuggestionsPanel'
import { Button } from '../../components/ui'
import { useToast } from '../../contexts/ToastContext'
import { ApiError, apiDownload, apiFetch } from '../../services/apiClient'
import type {
  ResumeAnalysisDTO,
  ResumeCurrentResponseDTO,
  ResumeRecordDTO,
} from '../../types/api'

type ResultTab = 'overview' | 'skills' | 'suggestions' | 'roadmap' | 'history'

const MAX_BYTES = 5 * 1024 * 1024

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function ResumeAnalyzerPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [data, setData] = useState<ResumeCurrentResponseDTO | null>(null)
  const [selectedAnalysis, setSelectedAnalysis] = useState<ResumeAnalysisDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [deletingResume, setDeletingResume] = useState(false)
  const [confirmRemoveResume, setConfirmRemoveResume] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [uploadError, setUploadError] = useState<{ message: string; isScanned?: boolean } | null>(null)
  const [analysisError, setAnalysisError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<ResultTab>('overview')

  const loadState = useCallback(async (preserveSelectedId?: number | null) => {
    try {
      const res = await apiFetch<ResumeCurrentResponseDTO>('/resume/current')
      setData(res)
      if (preserveSelectedId) {
        try {
          const full = await apiFetch<ResumeAnalysisDTO>(`/resume/analyses/${preserveSelectedId}`)
          setSelectedAnalysis(full)
          return
        } catch {
          // Fall through to latest_analysis
        }
      }
      setSelectedAnalysis(res.latest_analysis)
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to load AI Resume Analyzer.',
        'error',
      )
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    void loadState()
  }, [loadState])

  const handleFileUpload = async (file: File | null | undefined) => {
    if (!file) return
    setUploadError(null)
    setAnalysisError(null)
    setConfirmRemoveResume(false)

    const lower = file.name.toLowerCase()
    if (!lower.endsWith('.pdf') && !lower.endsWith('.docx')) {
      setUploadError({
        message: 'Unsupported file format. Please upload a PDF (.pdf) or Word (.docx) resume.',
      })
      return
    }
    if (file.size === 0) {
      setUploadError({ message: 'The selected file is empty. Please choose a valid resume.' })
      return
    }
    if (file.size > MAX_BYTES) {
      setUploadError({ message: 'File exceeds the 5 MB maximum upload limit.' })
      return
    }

    const formData = new FormData()
    formData.append('file', file)
    setUploading(true)
    try {
      const res = await apiFetch<{ resume: ResumeRecordDTO; message: string }>('/resume/upload', {
        method: 'POST',
        body: formData,
      })
      showToast(res.message, 'success')
      await loadState(selectedAnalysis?.id ?? null)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed.'
      const isScanned =
        msg.toLowerCase().includes('scanned') ||
        msg.toLowerCase().includes('no selectable text') ||
        msg.toLowerCase().includes('image-only')
      setUploadError({ message: msg, isScanned })
      showToast(isScanned ? 'No readable text found in PDF.' : msg, 'error')
    } finally {
      setUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleAnalyze = async () => {
    const resume = data?.active_resume
    if (!resume) return
    setAnalysisError(null)
    setAnalyzing(true)
    try {
      const result = await apiFetch<ResumeAnalysisDTO>(`/resume/${resume.id}/analyze`, {
        method: 'POST',
      })
      setSelectedAnalysis(result)
      setActiveTab('overview')
      showToast('AI Resume Analysis complete and saved securely.', 'success')
      await loadState(result.id)
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Unable to analyze resume right now.'
      setAnalysisError(message)
      showToast(message, 'error')
    } finally {
      setAnalyzing(false)
    }
  }

  const handleDownload = async () => {
    const resume = data?.active_resume
    if (!resume) return
    setDownloading(true)
    try {
      await apiDownload(`/resume/${resume.id}/download`, resume.original_filename)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Download failed.', 'error')
    } finally {
      setDownloading(false)
    }
  }

  const handleRemoveResume = async () => {
    const resume = data?.active_resume
    if (!resume) return
    setDeletingResume(true)
    try {
      await apiFetch<void>(`/resume/${resume.id}`, { method: 'DELETE' })
      setConfirmRemoveResume(false)
      setUploadError(null)
      setAnalysisError(null)
      showToast('Resume and its linked evaluations were removed.', 'success')
      await loadState(null)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to remove resume.', 'error')
    } finally {
      setDeletingResume(false)
    }
  }

  const handleSelectHistoryAnalysis = async (analysisId: number) => {
    try {
      const full = await apiFetch<ResumeAnalysisDTO>(`/resume/analyses/${analysisId}`)
      setSelectedAnalysis(full)
      setActiveTab('overview')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to open analysis.', 'error')
    }
  }

  const handleDeleteAnalysis = async (analysisId: number) => {
    try {
      await apiFetch<void>(`/resume/analyses/${analysisId}`, { method: 'DELETE' })
      showToast('Saved evaluation deleted.', 'success')
      const nextPreserve = selectedAnalysis?.id === analysisId ? null : selectedAnalysis?.id
      await loadState(nextPreserve)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete analysis.', 'error')
    }
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    const droppedFile = e.dataTransfer.files?.[0]
    void handleFileUpload(droppedFile)
  }

  if (loading || !data) {
    return (
      <StudentShell>
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-[20px] bg-surface-muted" />
          <div className="h-48 animate-pulse rounded-[20px] bg-surface-muted" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-[18px] bg-surface-muted" />
            ))}
          </div>
        </div>
      </StudentShell>
    )
  }

  const activeResume = data.active_resume
  const comparison = data.comparison_metrics
  const history = data.analyses_history

  const tabs: Array<{ key: ResultTab; label: string }> = [
    { key: 'overview', label: 'Overview' },
    { key: 'skills', label: 'Skill Match' },
    { key: 'suggestions', label: 'Suggestions' },
    { key: 'roadmap', label: 'Roadmap Alignment' },
    { key: 'history', label: `History (${history.length})` },
  ]

  return (
    <StudentShell>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#E3EDE6] px-3 py-0.5 text-[11px] font-bold text-[#174B3A] dark:bg-[#21372E] dark:text-[#83A98C]">
                {comparison.career_role_title}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E3EDE6] px-3 py-0.5 text-[11px] font-semibold text-[#174B3A] dark:bg-[#21372E] dark:text-[#C7DDD0]">
                <ShieldCheck className="h-3 w-3" /> Private Database Storage
              </span>
            </div>
            <h1 className="mt-1.5 text-2xl font-extrabold text-content-primary sm:text-3xl">
              AI Resume Analyzer
            </h1>
            <p className="mt-1 text-sm text-content-secondary">
              Evaluate your PDF or Word resume against {comparison.career_role_title} industry skills with grounded, non-fabricated improvement suggestions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              leftIcon={<Map className="h-4 w-4" />}
              onClick={() => navigate('/roadmap')}
            >
              Learning Roadmap
            </Button>
          </div>
        </div>

        {/* Upload / Active Resume Card */}
        <section className="rounded-[20px] border border-border-subtle bg-surface p-5 shadow-card sm:p-6">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={(e) => void handleFileUpload(e.target.files?.[0])}
          />

          {activeResume ? (
            <div className="space-y-4">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="flex min-w-0 items-start gap-3.5">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E3EDE6] text-[#174B3A] dark:bg-[#21372E] dark:text-[#83A98C]">
                    <FileText className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-base font-extrabold text-content-primary">
                        {activeResume.original_filename}
                      </h2>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E3EDE6] px-2.5 py-0.5 text-[11px] font-bold text-[#174B3A] dark:bg-[#21372E] dark:text-[#C7DDD0]">
                        <CheckCircle2 className="h-3 w-3" /> Text Extracted
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-content-secondary">
                      {activeResume.file_ext.toUpperCase()} · {formatFileSize(activeResume.file_size_bytes)} ·{' '}
                      {activeResume.word_count.toLocaleString()} words · {activeResume.page_count}{' '}
                      {activeResume.page_count === 1 ? 'page' : 'pages'} · Uploaded{' '}
                      {new Date(activeResume.uploaded_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    leftIcon={<Sparkles className={`h-4 w-4 ${analyzing ? 'animate-pulse' : ''}`} />}
                    onClick={() => void handleAnalyze()}
                    disabled={analyzing || uploading}
                  >
                    {analyzing
                      ? 'Analyzing Resume…'
                      : selectedAnalysis?.resume_id === activeResume.id
                        ? 'Re-analyze with AI'
                        : 'Analyze Resume with AI'}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Upload className="h-3.5 w-3.5" />}
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading || analyzing}
                  >
                    {uploading ? 'Uploading…' : 'Replace'}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Download className="h-3.5 w-3.5" />}
                    onClick={() => void handleDownload()}
                    disabled={downloading}
                  >
                    Download
                  </Button>
                  {confirmRemoveResume ? (
                    <div className="flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-2.5 py-1 dark:border-red-800 dark:bg-red-950/40">
                      <button
                        type="button"
                        disabled={deletingResume}
                        onClick={() => void handleRemoveResume()}
                        className="text-xs font-bold text-red-700 hover:underline dark:text-red-300"
                      >
                        {deletingResume ? 'Removing…' : 'Confirm Remove'}
                      </button>
                      <span className="text-red-300">·</span>
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveResume(false)}
                        className="text-xs font-semibold text-content-secondary"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveResume(true)}
                      aria-label="Remove uploaded resume"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface text-content-muted transition hover:border-red-300 hover:bg-red-50 hover:text-red-600 dark:hover:border-red-800 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {activeResume.extraction_warning && (
                <div className="flex items-start gap-2.5 rounded-xl bg-[#E3EDE6] p-3 text-xs text-[#20352C] dark:bg-[#342C1C] dark:text-[#EBD6A5]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{activeResume.extraction_warning}</span>
                </div>
              )}
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setDragActive(true)
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition sm:p-10 ${
                dragActive
                  ? 'border-[#174B3A] bg-[#E3EDE6]/50 dark:bg-[#21372E]/60'
                  : 'border-border-strong bg-surface-muted/30'
              }`}
            >
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E3EDE6] text-[#174B3A] dark:bg-[#21372E] dark:text-[#83A98C]">
                <Upload className="h-7 w-7" />
              </span>
              <h2 className="mt-4 text-lg font-extrabold text-content-primary">
                Upload Your Resume (PDF or DOCX)
              </h2>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-content-secondary">
                Drag and drop your resume here or browse from your device. Text-based PDF and Word (.docx) files up to 5 MB are supported. Files are stored privately and never exposed publicly.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Button
                  leftIcon={<Upload className="h-4 w-4" />}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading ? 'Extracting text…' : 'Choose Resume File'}
                </Button>
              </div>
              <p className="mt-3 text-[11px] text-content-muted">
                Tip: Scanned/image-only PDFs cannot be text-extracted — export as selectable PDF or .docx for best accuracy.
              </p>
            </div>
          )}

          {/* Upload Error / Scanned PDF Explanation */}
          {uploadError && (
            <div
              role="alert"
              className={`mt-4 flex items-start gap-3 rounded-xl border p-3.5 text-xs ${
                uploadError.isScanned
                  ? 'border-amber-300 bg-[#E3EDE6] text-[#20352C] dark:border-amber-700 dark:bg-[#342C1C] dark:text-[#EBD6A5]'
                  : 'border-red-300 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'
              }`}
            >
              {uploadError.isScanned ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <div>
                <p className="font-bold">
                  {uploadError.isScanned ? 'Scanned or Image-Only PDF Detected' : 'Upload Validation Error'}
                </p>
                <p className="mt-0.5 leading-relaxed">{uploadError.message}</p>
              </div>
            </div>
          )}

          {/* Analysis Error */}
          {analysisError && (
            <div
              role="alert"
              className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs text-red-700 sm:flex-row sm:items-center dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-bold">AI Analysis Could Not Complete</p>
                  <p className="mt-0.5">{analysisError}</p>
                </div>
              </div>
              {activeResume && (
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  onClick={() => void handleAnalyze()}
                  disabled={analyzing}
                >
                  Retry
                </Button>
              )}
            </div>
          )}
        </section>

        {/* Analyzing Loading State */}
        {analyzing && (
          <div className="rounded-[20px] border border-[#174B3A]/30 bg-[#E3EDE6]/50 p-6 text-center dark:border-[#3B574B]/40 dark:bg-[#21372E]/50">
            <Sparkles className="mx-auto h-7 w-7 animate-pulse text-[#174B3A] dark:text-[#83A98C]" />
            <h2 className="mt-3 text-base font-extrabold text-content-primary">
              Analyzing your resume against {comparison.career_role_title} standards…
            </h2>
            <p className="mt-1 text-xs text-content-secondary">
              Checking section completeness, extracting evidence-backed skills, comparing industry weights, and preparing grounded suggestions.
            </p>
          </div>
        )}

        {/* Evaluation Dashboard / Tabs */}
        {selectedAnalysis ? (
          <div className="space-y-5">
            {/* Navigation Tabs */}
            <div
              className="flex flex-wrap gap-2"
              role="tablist"
              aria-label="Resume analysis sections"
            >
              {tabs.map((tab) => {
                const active = activeTab === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.key)}
                    className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                      active
                        ? 'bg-[#174B3A] text-white shadow-sm'
                        : 'border border-border-subtle bg-surface text-content-secondary hover:border-border-strong'
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>

            {/* Tab Content */}
            {activeTab === 'overview' && (
              <div className="space-y-5">
                <ResumeScoreBreakdown
                  breakdown={selectedAnalysis.score_breakdown}
                  comparison={comparison}
                />

                {/* Executive Summary */}
                <section className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-extrabold text-content-primary">
                      Executive Review Summary
                    </h2>
                    <span className="text-[11px] text-content-muted">
                      Evaluated {new Date(selectedAnalysis.created_at).toLocaleString()} ·{' '}
                      {selectedAnalysis.resume_filename || 'Uploaded Resume'}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-content-secondary">
                    {selectedAnalysis.analysis_summary}
                  </p>
                </section>

                {/* Strengths vs Improvement Areas */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <section className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
                    <h3 className="flex items-center gap-2 text-sm font-extrabold text-content-primary">
                      <CheckCircle2 className="h-4 w-4 text-[#1E4637] dark:text-[#C7DDD0]" />
                      Identified Strengths
                    </h3>
                    <ul className="mt-3 space-y-2 text-xs leading-relaxed text-content-secondary">
                      {selectedAnalysis.strengths.map((s, idx) => (
                        <li key={idx} className="flex items-start gap-2 rounded-xl bg-[#E3EDE6]/55 px-3 py-2 text-[#174B3A] dark:bg-[#21372E]/70 dark:text-[#C7DDD0]">
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#174B3A] dark:bg-[#83A98C]" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
                    <h3 className="flex items-center gap-2 text-sm font-extrabold text-content-primary">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      Areas Requiring Improvement
                    </h3>
                    <ul className="mt-3 space-y-2 text-xs leading-relaxed text-content-secondary">
                      {selectedAnalysis.improvement_areas.map((area, idx) => (
                        <li key={idx} className="flex items-start gap-2 rounded-xl bg-[#E3EDE6]/70 px-3 py-2 text-[#20352C] dark:bg-[#342C1C]/80 dark:text-[#EBD6A5]">
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                          <span>{area}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>

                {/* Extracted Skills Snapshot */}
                <section className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
                  <h3 className="text-sm font-extrabold text-content-primary">
                    Skills Detected in Your Resume
                  </h3>
                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <p className="text-xs font-bold text-content-secondary">
                        Technical Skills ({selectedAnalysis.extracted_skills.technical.length})
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {selectedAnalysis.extracted_skills.technical.length > 0 ? (
                          selectedAnalysis.extracted_skills.technical.map((sk, idx) => (
                            <span
                              key={idx}
                              title={sk.evidence_excerpt}
                              className="rounded-full bg-[#E3EDE6] px-2.5 py-1 text-[11px] font-semibold text-[#20352C] dark:bg-[#21372E] dark:text-[#83A98C]"
                            >
                              {sk.skill_name}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-content-muted">None extracted.</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-content-secondary">
                        Soft & Professional Skills ({selectedAnalysis.extracted_skills.soft.length})
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {selectedAnalysis.extracted_skills.soft.length > 0 ? (
                          selectedAnalysis.extracted_skills.soft.map((sk, idx) => (
                            <span
                              key={idx}
                              title={sk.evidence_excerpt}
                              className="rounded-full bg-[#E3EDE6]/55 px-2.5 py-1 text-[11px] font-semibold text-[#1E4637] dark:bg-[#21372E] dark:text-[#EBD6A5]"
                            >
                              {sk.skill_name}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-content-muted">None extracted.</span>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {activeTab === 'skills' && (
              <ResumeSkillMatchPanel
                skillMatching={selectedAnalysis.skill_matching}
                careerRoleTitle={selectedAnalysis.career_role_title}
              />
            )}

            {activeTab === 'suggestions' && (
              <ResumeSuggestionsPanel analysis={selectedAnalysis} />
            )}

            {activeTab === 'roadmap' && (
              <div className="space-y-4">
                <div className="flex flex-col justify-between gap-3 rounded-[18px] border border-[#174B3A]/30 bg-[#E3EDE6]/50 p-4 sm:flex-row sm:items-center dark:border-[#3B574B]/40 dark:bg-[#21372E]/50">
                  <div>
                    <h3 className="text-sm font-extrabold text-content-primary">
                      Non-Destructive Roadmap Alignment
                    </h3>
                    <p className="mt-0.5 text-xs text-content-secondary">
                      {selectedAnalysis.roadmap_alignment.non_destructive_note}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    onClick={() => navigate('/roadmap')}
                  >
                    Open Roadmap
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {selectedAnalysis.roadmap_alignment.items.map((item) => {
                    const overlapBadge =
                      item.overlap_type === 'both_missing_or_weak'
                        ? { label: 'Resume + Assessment Priority', cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200' }
                        : item.overlap_type === 'resume_gap_only'
                          ? { label: 'Add Evidence on CV', cls: 'bg-[#E3EDE6] text-[#20352C] dark:bg-[#342C1C] dark:text-[#EBD6A5]' }
                          : item.overlap_type === 'assessment_gap_only'
                            ? { label: 'Practice Deeper', cls: 'bg-[#E3EDE6]/60 text-[#1E4637] dark:bg-[#21372E] dark:text-[#EBD6A5]' }
                            : { label: 'Aligned Strength', cls: 'bg-[#E3EDE6] text-[#174B3A] dark:bg-[#21372E] dark:text-[#C7DDD0]' }
                    return (
                      <article
                        key={item.skill_id}
                        className="flex flex-col justify-between rounded-[18px] border border-border-subtle bg-surface p-4 shadow-card"
                      >
                        <div>
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h4 className="text-sm font-extrabold text-content-primary">
                              {item.skill_name}
                            </h4>
                            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${overlapBadge.cls}`}>
                              {overlapBadge.label}
                            </span>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-content-secondary">
                            {item.guidance}
                          </p>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-2.5 text-[11px]">
                          <span className="text-content-muted">
                            CV: <strong className="capitalize text-content-primary">{item.resume_status.replace('_', ' ')}</strong> · Assessment:{' '}
                            <strong className="capitalize text-content-primary">{item.assessment_status.replace('_', ' ')}</strong>
                          </span>
                          {item.roadmap_activity_id && (
                            <button
                              type="button"
                              onClick={() => navigate(`/roadmap?stage=${item.roadmap_activity_id}`)}
                              className="inline-flex items-center gap-1 font-bold text-[#174B3A] hover:underline dark:text-[#83A98C]"
                            >
                              Stage {item.roadmap_stage_order} <ArrowRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </div>
              </div>
            )}

            {activeTab === 'history' && (
              <ResumeHistoryPanel
                history={history}
                activeAnalysisId={selectedAnalysis.id}
                onSelectAnalysis={(id) => void handleSelectHistoryAnalysis(id)}
                onDeleteAnalysis={handleDeleteAnalysis}
              />
            )}
          </div>
        ) : (
          <div className="rounded-[20px] border border-border-subtle bg-surface p-8 text-center shadow-card">
            <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E3EDE6] text-[#174B3A] dark:bg-[#21372E] dark:text-[#83A98C]">
              <FileSearch className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-lg font-extrabold text-content-primary">
              {activeResume
                ? 'Ready to Analyze Your Uploaded Resume'
                : 'No Resume Evaluation Yet'}
            </h2>
            <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-content-secondary">
              {activeResume
                ? `Click "Analyze Resume with AI" above to compare ${activeResume.original_filename} against ${comparison.career_role_title} industry skills and receive grounded rewrite suggestions.`
                : 'Upload your PDF or DOCX resume above to evaluate structure, grammar, career-specific skill alignment, and personalized improvement recommendations.'}
            </p>
            {history.length > 0 && (
              <div className="mt-5 text-left">
                <ResumeHistoryPanel
                  history={history}
                  activeAnalysisId={null}
                  onSelectAnalysis={(id) => void handleSelectHistoryAnalysis(id)}
                  onDeleteAnalysis={handleDeleteAnalysis}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </StudentShell>
  )
}

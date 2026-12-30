import React, { useCallback, useEffect, useState } from 'react'
import { Cpu, ExternalLink, Link2, Plus, Search, Trash2, Upload } from 'lucide-react'
import { AdminShell } from '../../components/layout/AdminShell'
import { Button, Input, Modal, ProgressBar } from '../../components/ui'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch, safeExternalHref } from '../../services/apiClient'
import type {
  CareerRoleDTO,
  JobDescriptionDTO,
  JobDescriptionUrlFetchDTO,
} from '../../types/api'

const PLATFORM_OPTIONS = ['All', 'LinkedIn', 'Indeed', 'Company Career Page', 'Manual Entry'] as const

export function AdminJobDescriptionsPage() {
  const { showToast } = useToast()
  const [jds, setJds] = useState<JobDescriptionDTO[]>([])
  const [qaRoleId, setQaRoleId] = useState<number>(1)
  const [search, setSearch] = useState('')
  const [platformFilter, setPlatformFilter] = useState<string>('All')
  const [selectedJd, setSelectedJd] = useState<JobDescriptionDTO | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [mode, setMode] = useState<'paste' | 'url' | 'upload'>('paste')

  const [jobTitle, setJobTitle] = useState('QA Engineer')
  const [company, setCompany] = useState('')
  const [location, setLocation] = useState('Colombo / Remote')
  const [platform, setPlatform] = useState('Manual Entry')
  const [collectedDate, setCollectedDate] = useState('2026-12-08')
  const [sourceUrl, setSourceUrl] = useState('')
  const [originalText, setOriginalText] = useState('')
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [isSampleData, setIsSampleData] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [fetchingUrl, setFetchingUrl] = useState(false)
  const [fetchPreview, setFetchPreview] = useState<JobDescriptionUrlFetchDTO | null>(null)

  const loadData = useCallback(async () => {
    try {
      const [jdList, roleList] = await Promise.all([
        apiFetch<JobDescriptionDTO[]>('/admin/job-descriptions'),
        apiFetch<CareerRoleDTO[]>('/roles'),
      ])
      setJds(jdList)
      setSelectedJd((prev) =>
        prev ? jdList.find((j) => j.id === prev.id) ?? jdList[0] ?? null : jdList[0] ?? null
      )
      const qa = roleList.find((r) => r.slug === 'qa-engineer') || roleList[0]
      if (qa) setQaRoleId(qa.id)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load job descriptions.', 'error')
    }
  }, [showToast])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleFetchUrl = async () => {
    const trimmed = sourceUrl.trim()
    if (!trimmed) {
      showToast('Please enter a LinkedIn, Indeed, or company career page URL.', 'error')
      return
    }
    setFetchingUrl(true)
    setFetchPreview(null)
    try {
      const preview = await apiFetch<JobDescriptionUrlFetchDTO>('/admin/job-descriptions/fetch-url', {
        method: 'POST',
        body: JSON.stringify({ url: trimmed }),
      })
      setFetchPreview(preview)
      setSourceUrl(preview.normalized_url)
      setPlatform(preview.source_platform)
      if (preview.status === 'ok') {
        if (preview.job_title) setJobTitle(preview.job_title)
        if (preview.company) setCompany(preview.company)
        if (preview.location) setLocation(preview.location)
        if (preview.published_or_collected_date) setCollectedDate(preview.published_or_collected_date)
        if (preview.extracted_text) setOriginalText(preview.extracted_text)
        showToast(`Fetched preview from ${preview.source_platform}. Review before saving.`, 'success')
      } else {
        showToast(preview.message, 'info')
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to fetch job posting URL.', 'error')
    } finally {
      setFetchingUrl(false)
    }
  }

  const handleCreateJd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (mode === 'url' && originalText.trim().length < 20) {
      showToast('Fetch a job posting preview first, or switch to Paste Text / PDF Upload.', 'error')
      return
    }
    setSubmitting(true)
    try {
      let created: JobDescriptionDTO
      if (mode === 'upload') {
        if (!uploadFile) {
          showToast('Please select a PDF, DOCX, or TXT file.', 'error')
          setSubmitting(false)
          return
        }
        const form = new FormData()
        form.append('career_role_id', String(qaRoleId))
        form.append('job_title', jobTitle)
        form.append('company', company)
        form.append('location', location)
        form.append('source_platform', platform)
        form.append('published_or_collected_date', collectedDate)
        if (sourceUrl) form.append('source_url', sourceUrl)
        form.append('is_sample_data', String(isSampleData))
        form.append('file', uploadFile)
        created = await apiFetch<JobDescriptionDTO>('/admin/job-descriptions/upload', {
          method: 'POST',
          body: form,
        })
      } else {
        created = await apiFetch<JobDescriptionDTO>('/admin/job-descriptions', {
          method: 'POST',
          body: JSON.stringify({
            career_role_id: qaRoleId,
            job_title: jobTitle,
            company,
            location,
            published_or_collected_date: collectedDate,
            source_platform: platform,
            source_url: sourceUrl || null,
            original_text: originalText,
            is_sample_data: isSampleData,
            run_nlp_extraction: true,
          }),
        })
      }

      setModalOpen(false)
      setOriginalText('')
      setUploadFile(null)
      setFetchPreview(null)
      setSelectedJd(created)
      await loadData()
      showToast(`Job description saved & extracted ${created.extracted_skill_count} skills.`, 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save job description.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleRunExtraction = async (jdId: number) => {
    try {
      const res = await apiFetch<unknown[]>(`/admin/job-descriptions/${jdId}/extract`, { method: 'POST' })
      await loadData()
      showToast(`NLP extraction completed (${res.length} skills extracted for review).`, 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'NLP extraction failed.', 'error')
    }
  }

  const handleDelete = async (jdId: number) => {
    try {
      await apiFetch(`/admin/job-descriptions/${jdId}`, { method: 'DELETE' })
      if (selectedJd?.id === jdId) setSelectedJd(null)
      await loadData()
      showToast('Job description removed.', 'info')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete JD.', 'error')
    }
  }

  const filtered = jds.filter((j) => {
    const q = search.trim().toLowerCase()
    const matchesSearch = !q || j.job_title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q)
    const matchesPlatform =
      platformFilter === 'All' || j.source_platform.toLowerCase() === platformFilter.toLowerCase()
    return matchesSearch && matchesPlatform
  })
  const selectedSafeUrl = safeExternalHref(selectedJd?.source_url)

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-content-primary sm:text-3xl">
              Job Description Management
            </h1>
            <p className="mt-1 text-sm text-content-secondary">
              Collect and manage QA Engineer job descriptions (30–50 target corpus) for traceable skill extraction.
            </p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
            Add Job Description
          </Button>
        </div>

        {/* Summary Cards (Figma Page 10) */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
            <p className="text-xs font-semibold text-content-muted">Collection progress</p>
            <p className="mt-1 text-2xl font-extrabold text-[#174B3A] dark:text-[#83A98C]">
              {jds.length} of ~50 target
            </p>
            <div className="mt-3">
              <ProgressBar value={Math.min(100, (jds.length / 50) * 100)} />
            </div>
          </div>

          <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
            <p className="text-xs font-semibold text-content-muted">Duplicate Prevention</p>
            <p className="mt-1 text-lg font-extrabold text-content-primary">SHA-256 Content Hash</p>
            <p className="mt-1 text-xs text-content-muted">
              Supports public URL preview (LinkedIn, Indeed, career pages), pasted text, plus PDF/DOCX/TXT files.
            </p>
          </div>

          <div className="rounded-[18px] border border-border-subtle bg-[#E3EDE6] p-5 text-[#20352C] shadow-card dark:bg-[#342C1C] dark:text-[#EBD6A5]">
            <p className="text-xs font-bold">Data Ethics Notice</p>
            <p className="mt-1 text-xs leading-relaxed">
              Starter records represent an illustrative sample dataset pending verified industry job postings.
            </p>
          </div>
        </div>

        {/* Search + Platform Filter + Table + Record Preview */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-content-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter job descriptions..."
              className="min-h-[42px] w-full rounded-full border border-border-subtle bg-surface pl-10 pr-4 text-xs focus:border-[#174B3A] focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter by source platform"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="min-h-[42px] rounded-full border border-border-subtle bg-surface px-4 text-xs font-semibold text-content-secondary focus:border-[#174B3A] focus:outline-none"
          >
            {PLATFORM_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'All' ? 'All Platforms' : opt}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-hidden rounded-[18px] border border-border-subtle bg-surface shadow-card">
          <div className="max-h-96 overflow-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead className="sticky top-0 border-b border-border-subtle bg-surface-muted text-content-muted">
                <tr>
                  <th className="px-4 py-3 font-bold">Job Title</th>
                  <th className="px-4 py-3 font-bold">Company</th>
                  <th className="px-4 py-3 font-bold">Date</th>
                  <th className="px-4 py-3 font-bold">Source</th>
                  <th className="px-4 py-3 font-bold">Skills</th>
                  <th className="px-4 py-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filtered.map((jd) => (
                  <tr
                    key={jd.id}
                    onClick={() => setSelectedJd(jd)}
                    className={`cursor-pointer transition ${
                      selectedJd?.id === jd.id ? 'bg-[#E3EDE6]/45 dark:bg-[#21372E]/60' : 'hover:bg-surface-muted/30'
                    }`}
                  >
                    <td className="px-4 py-3 font-bold text-content-primary">{jd.job_title}</td>
                    <td className="px-4 py-3 text-content-secondary">
                      {jd.company}{' '}
                      {jd.is_sample_data && (
                        <span className="ml-1 rounded-full bg-[#E3EDE6] px-2 py-0.5 text-[10px] font-bold text-[#20352C]">
                          Sample
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-content-muted">{jd.published_or_collected_date}</td>
                    <td className="px-4 py-3 text-content-secondary">{jd.source_platform}</td>
                    <td className="px-4 py-3 font-bold text-[#174B3A] dark:text-[#83A98C]">
                      {jd.extracted_skill_count}
                    </td>
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<Cpu className="h-3.5 w-3.5" />}
                          onClick={() => void handleRunExtraction(jd.id)}
                        >
                          Extract
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${jd.job_title}`}
                          onClick={() => void handleDelete(jd.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Record Preview (Figma Page 10) */}
        {selectedJd && (
          <div className="rounded-[18px] border border-border-subtle bg-surface p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-content-primary">
                Record Preview — {selectedJd.job_title} · {selectedJd.company}
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-content-muted">
                {selectedSafeUrl && (
                  <a
                    href={selectedSafeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#174B3A] hover:underline dark:text-[#83A98C]"
                  >
                    <ExternalLink className="h-3 w-3" /> Open Source ({selectedJd.source_platform})
                  </a>
                )}
                <span>SHA-256: {selectedJd.content_hash.slice(0, 16)}…</span>
              </div>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-content-secondary">
              {selectedJd.original_text}
            </p>
          </div>
        )}
      </div>

      {/* Add Job Description Modal (URL Preview, Paste Text, OR PDF/DOCX/TXT upload) */}
      <Modal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setFetchPreview(null)
        }}
        title="Add Job Description"
        subtitle="Import from a public URL (LinkedIn, Indeed, career page), paste JD text, or upload a PDF/DOCX/TXT document."
        maxWidthClass="max-w-xl"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setModalOpen(false)
                setFetchPreview(null)
              }}
            >
              Cancel
            </Button>
            <Button type="submit" form="jd-upsert-form" disabled={submitting || fetchingUrl}>
              {submitting ? 'Processing...' : 'Save & Run NLP Extraction'}
            </Button>
          </>
        }
      >
        <form id="jd-upsert-form" onSubmit={handleCreateJd} className="space-y-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setMode('url')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${
                mode === 'url' ? 'border-[#174B3A] bg-[#E3EDE6] text-[#174B3A]' : 'border-border-subtle'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" /> Import from URL
            </button>
            <button
              type="button"
              onClick={() => setMode('paste')}
              className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                mode === 'paste' ? 'border-[#174B3A] bg-[#E3EDE6] text-[#174B3A]' : 'border-border-subtle'
              }`}
            >
              Paste JD Text
            </button>
            <button
              type="button"
              onClick={() => setMode('upload')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${
                mode === 'upload' ? 'border-[#174B3A] bg-[#E3EDE6] text-[#174B3A]' : 'border-border-subtle'
              }`}
            >
              <Upload className="h-3.5 w-3.5" /> Upload PDF / DOCX / TXT
            </button>
          </div>

          {mode === 'url' && (
            <div className="space-y-2.5 rounded-xl border border-border-subtle bg-surface-muted/40 p-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <Input
                    label="Public Job Posting URL"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    placeholder="https://company.com/careers/qa-engineer"
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={fetchingUrl}
                  onClick={() => void handleFetchUrl()}
                >
                  {fetchingUrl ? 'Fetching...' : 'Fetch Preview'}
                </Button>
              </div>
              <p className="text-[11px] text-content-muted">
                Public HTTP only (LinkedIn, Indeed, company career pages). Blocked or login-gated pages fall back cleanly to paste text or PDF upload.
              </p>

              {fetchPreview && fetchPreview.status === 'ok' && (
                <div className="rounded-xl border border-[#174B3A]/30 bg-[#E3EDE6]/50 p-3 text-xs text-content-primary dark:bg-[#21372E]/60">
                  <p className="font-bold">
                    Preview extracted from {fetchPreview.source_platform} (
                    {fetchPreview.extraction_method === 'json_ld' ? 'JSON-LD JobPosting' : 'HTML text fallback'})
                  </p>
                  <p className="mt-0.5 text-[11px] text-content-secondary">{fetchPreview.message}</p>
                </div>
              )}

              {fetchPreview && fetchPreview.status === 'fallback_required' && (
                <div
                  role="alert"
                  className="space-y-2 rounded-xl border border-[#EBD6A5] bg-[#F7EED7] p-3 text-xs text-[#6C4E12] dark:border-[#52452B]/60 dark:bg-[#342C1C] dark:text-[#EBD6A5]"
                >
                  <p className="font-bold">Direct URL fetch unavailable ({fetchPreview.source_platform})</p>
                  <p className="text-[11px] leading-relaxed">{fetchPreview.message}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={fetchPreview.suggested_fallback === 'pdf' ? 'secondary' : 'primary'}
                      onClick={() => setMode('paste')}
                    >
                      Switch to Paste Text
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={fetchPreview.suggested_fallback === 'pdf' ? 'primary' : 'secondary'}
                      onClick={() => setMode('upload')}
                    >
                      Switch to PDF / DOCX Upload
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Job Title" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} required />
            <Input label="Company" value={company} onChange={(e) => setCompany(e.target.value)} required />
            <Input label="Location" value={location} onChange={(e) => setLocation(e.target.value)} />
            <div>
              <Input
                label="Source Platform"
                list="jd-platform-suggestions"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                required
              />
              <datalist id="jd-platform-suggestions">
                <option value="LinkedIn" />
                <option value="Indeed" />
                <option value="Company Career Page" />
                <option value="Manual Entry" />
              </datalist>
            </div>
            <Input label="Published / Collected Date" type="date" value={collectedDate} onChange={(e) => setCollectedDate(e.target.value)} required />
            <Input label="Source URL (optional)" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://..." />
          </div>

          {mode === 'paste' || mode === 'url' ? (
            <div>
              <label className="text-xs font-semibold text-content-secondary">
                {mode === 'url' ? 'Extracted Job Description Text (editable)' : 'Job Description Text'}
              </label>
              <textarea
                rows={5}
                value={originalText}
                onChange={(e) => setOriginalText(e.target.value)}
                placeholder={
                  mode === 'url'
                    ? 'Click "Fetch Preview" above to populate text, or switch to Paste JD Text / PDF Upload.'
                    : 'Paste full QA Engineer requirements...'
                }
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface p-3 text-xs focus:border-[#174B3A] focus:outline-none"
                required={mode === 'paste'}
              />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border-strong p-4 text-xs">
              <label className="block font-semibold text-content-primary">Select File (.pdf, .docx, .txt · max 10MB)</label>
              <input
                type="file"
                accept=".pdf,.docx,.txt"
                required={mode === 'upload'}
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                className="mt-2 w-full text-xs"
              />
            </div>
          )}
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-content-secondary">
            <input
              type="checkbox"
              checked={isSampleData}
              onChange={(e) => setIsSampleData(e.target.checked)}
              className="h-4 w-4 accent-[#174B3A]"
            />
            Mark this record as illustrative sample data (not verified external job posting)
          </label>
        </form>
      </Modal>
    </AdminShell>
  )
}

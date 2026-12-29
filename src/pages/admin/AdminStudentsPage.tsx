import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { AdminShell } from '../../components/layout/AdminShell'
import { Button } from '../../components/ui'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../services/apiClient'
import type { AdminStudentDTO } from '../../types/api'

export function AdminStudentsPage() {
  const [searchParams] = useSearchParams()
  const { showToast } = useToast()
  const [students, setStudents] = useState<AdminStudentDTO[]>([])
  const [search, setSearch] = useState(searchParams.get('q') || '')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setSearch(searchParams.get('q') || '')
  }, [searchParams])

  const loadStudents = useCallback(async () => {
    try {
      const res = await apiFetch<AdminStudentDTO[]>('/admin/students')
      setStudents(res)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to fetch students.', 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    void loadStudents()
  }, [loadStudents])

  const toggleStatus = async (student: AdminStudentDTO) => {
    try {
      await apiFetch(`/admin/students/${student.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !student.is_active }),
      })
      setStudents((prev) =>
        prev.map((s) => (s.id === student.id ? { ...s, is_active: !s.is_active } : s))
      )
      showToast(`${student.full_name} marked ${student.is_active ? 'inactive' : 'active'}.`, 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status.', 'error')
    }
  }

  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase()
    return !q || s.full_name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
  })

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-extrabold text-content-primary sm:text-3xl">Student Accounts</h1>
            <p className="mt-1 text-sm text-content-secondary">
              Inspect registered university students and manage account access.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-content-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email..."
              className="min-h-[44px] w-full rounded-full border border-border-subtle bg-surface pl-10 pr-4 text-xs text-content-primary focus:border-[#6542C8] focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-hidden rounded-[18px] border border-border-subtle bg-surface shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead className="border-b border-border-subtle bg-surface-muted/60 text-content-muted">
                <tr>
                  <th className="px-4 py-3 font-bold">Student</th>
                  <th className="px-4 py-3 font-bold">Career Role</th>
                  <th className="px-4 py-3 font-bold">Assessments</th>
                  <th className="px-4 py-3 font-bold">XP</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 text-right font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-content-muted">
                      Loading students...
                    </td>
                  </tr>
                ) : (
                  filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-surface-muted/30">
                      <td className="px-4 py-3">
                        <p className="font-bold text-content-primary">
                          {s.full_name}{' '}
                          {s.is_sample_data && (
                            <span className="ml-1 rounded-full bg-[#FFF0C2] px-2 py-0.5 text-[10px] font-bold text-[#7A5900]">
                              Sample
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-content-muted">{s.email}</p>
                      </td>
                      <td className="px-4 py-3 text-content-secondary">{s.selected_role}</td>
                      <td className="px-4 py-3 font-semibold">{s.completed_assessments}</td>
                      <td className="px-4 py-3 font-bold text-[#6542C8] dark:text-[#B49BFF]">
                        {s.xp_total} XP
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            s.is_active
                              ? 'bg-[#D9F4E8] text-[#175A3E] dark:bg-[#183A31] dark:text-emerald-200'
                              : 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                          }`}
                        >
                          {s.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant={s.is_active ? 'secondary' : 'lavender'}
                          onClick={() => void toggleStatus(s)}
                        >
                          {s.is_active ? 'Deactivate' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  )
}

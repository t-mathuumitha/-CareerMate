import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UserCheck } from 'lucide-react'
import { Button, Input, Logo, ThemeToggle } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../services/apiClient'
import type { UserDTO } from '../../types/api'

export function OnboardingPage() {
  const { user, setUser } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState(user?.full_name || '')
  const [university, setUniversity] = useState(user?.profile?.university_name || '')
  const [degree, setDegree] = useState(user?.profile?.degree_program || '')
  const [year, setYear] = useState(user?.profile?.academic_year || '')
  const [phone, setPhone] = useState(user?.profile?.phone || '')
  const [studentId, setStudentId] = useState(user?.profile?.student_id_number || '')
  const [saving, setSaving] = useState(false)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const updated = await apiFetch<UserDTO>('/student/profile', {
        method: 'PUT',
        body: JSON.stringify({
          full_name: fullName.trim() || undefined,
          university_name: university.trim() || null,
          degree_program: degree.trim() || null,
          academic_year: year.trim() || null,
          phone: phone.trim() || null,
          student_id_number: studentId.trim() || null,
          onboarding_completed: true,
        }),
      })
      setUser(updated)
      showToast('Profile saved! Now select your career role.', 'success')
      navigate('/career-role')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save profile.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface-main px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-4xl">
        {/* Top Onboarding Stepper (Figma Page 03) */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Logo size="md" />
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="rounded-full bg-[#6542C8] px-3 py-1 text-white">1 Profile</span>
            <span className="rounded-full bg-surface-muted px-3 py-1 text-content-muted">2 Career Role</span>
            <span className="rounded-full bg-surface-muted px-3 py-1 text-content-muted">3 Dashboard</span>
            <ThemeToggle />
          </div>
        </header>

        <div className="mt-8 rounded-[24px] border border-border-subtle bg-surface p-6 shadow-card sm:p-10">
          <h1 className="text-2xl font-extrabold text-content-primary sm:text-3xl">
            Set up your profile
          </h1>
          <p className="mt-1 text-sm text-content-secondary">
            Tell us a little about yourself. This helps personalise your CareerMate journey.
          </p>

          <form onSubmit={handleSave} className="mt-6 space-y-6">
            <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-surface-muted p-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E9DFFF] text-[#6542C8] dark:bg-[#2F2957] dark:text-[#C5B3FF]">
                <UserCheck className="h-7 w-7" />
              </div>
              <div>
                <p className="text-sm font-bold text-content-primary">{user?.email}</p>
                <p className="text-xs text-content-muted">
                  Complete your university details so readiness reports reflect your academic profile.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Nimali Perera"
                required
              />
              <Input
                label="University"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="e.g. University of Vavuniya"
              />
              <Input
                label="Degree Programme"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                placeholder="e.g. BSc (Hons) ICT"
              />
              <Input
                label="Academic Year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="e.g. Year 3"
              />
              <Input
                label="Student Registration ID"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="e.g. 2022/ICTS/129"
              />
              <Input
                label="Phone Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+94 77 123 4567"
              />
            </div>

            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={() => navigate('/career-role')}>
                Skip for now
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving Profile...' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

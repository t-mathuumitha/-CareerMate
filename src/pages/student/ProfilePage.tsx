import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Award, Briefcase, Edit3, Lock, LogOut } from 'lucide-react'
import { StudentShell } from '../../components/layout/StudentShell'
import { Button, Input, Modal, ThemeToggle } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../services/apiClient'
import type { UserDTO, UserPreferenceDTO } from '../../types/api'

export function ProfilePage({ initialSection = 'profile' }: { initialSection?: 'profile' | 'settings' }) {
  const { user, setUser, logout } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const profile = user?.profile
  const prefs = user?.preferences

  const [editOpen, setEditOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)

  const [fullName, setFullName] = useState(user?.full_name || '')
  const [university, setUniversity] = useState(profile?.university_name || '')
  const [degree, setDegree] = useState(profile?.degree_program || '')
  const [year, setYear] = useState(profile?.academic_year || '')
  const [phone, setPhone] = useState(profile?.phone || '')
  const [studentId, setStudentId] = useState(profile?.student_id_number || '')
  const [bio, setBio] = useState(profile?.bio || '')
  const [savingProfile, setSavingProfile] = useState(false)

  useEffect(() => {
    setFullName(user?.full_name || '')
    setUniversity(profile?.university_name || '')
    setDegree(profile?.degree_program || '')
    setYear(profile?.academic_year || '')
    setPhone(profile?.phone || '')
    setStudentId(profile?.student_id_number || '')
    setBio(profile?.bio || '')
  }, [editOpen, profile, user])

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingProfile(true)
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
          bio: bio.trim() || null,
        }),
      })
      setUser(updated)
      setEditOpen(false)
      showToast('Profile details updated.', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save profile.', 'error')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleTogglePreference = async (
    key: 'email_notifications' | 'assessment_reminders' | 'roadmap_reminders',
    nextVal: boolean
  ) => {
    try {
      const updatedPref = await apiFetch<UserPreferenceDTO>('/student/preferences', {
        method: 'PUT',
        body: JSON.stringify({ [key]: nextVal }),
      })
      setUser((prev) => (prev ? { ...prev, preferences: updatedPref } : prev))
      showToast('Account preference saved.', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update preference.', 'error')
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingPassword(true)
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      })
      setPasswordOpen(false)
      setCurrentPassword('')
      setNewPassword('')
      showToast('Password updated successfully.', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update password.', 'error')
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-editorial text-2xl font-semibold tracking-tight text-content-primary sm:text-3xl">
            {initialSection === 'settings' ? 'Account Settings' : 'My Profile'}
          </h1>
          <Button leftIcon={<Edit3 className="h-4 w-4" />} onClick={() => setEditOpen(true)}>
            Edit Profile
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Avatar + Badges Card */}
          <div className="flex flex-col items-center rounded-xl border border-border-subtle bg-surface-card p-6 text-center shadow-card lg:col-span-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-border-strong bg-accent text-2xl font-semibold text-[#FFFFFF]">
              {user?.full_name.slice(0, 2).toUpperCase()}
            </div>
            <h2 className="mt-3 text-lg font-bold text-content-primary">{user?.full_name}</h2>
            <p className="text-xs text-content-muted">{user?.email}</p>
            <span className="mt-2.5 rounded-md border border-border-subtle bg-sage-wash px-2.5 py-1 text-xs font-semibold text-sage-ink">
              {profile?.selected_career_role_title || 'No role selected'} pathway
            </span>

            <div className="mt-4 flex flex-wrap justify-center gap-1.5">
              {(user?.badges || []).map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center gap-1 rounded-md border border-[#174B3A] bg-[#E3EDE6] px-2.5 py-1 text-[11px] font-semibold text-[#20352C] dark:border-[#52452B] dark:bg-[#342C1C] dark:text-[#EBD6A5]"
                >
                  <Award className="h-3 w-3" /> {badge}
                </span>
              ))}
            </div>
          </div>

          {/* Information & Career Role */}
          <div className="space-y-5 lg:col-span-8">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card">
                <h3 className="border-b border-border-subtle pb-2.5 text-sm font-bold text-content-primary">
                  Student Information
                </h3>
                <dl className="mt-3 space-y-2.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-content-muted">Full name</dt>
                    <dd className="font-semibold text-content-primary">{user?.full_name}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-content-muted">University email</dt>
                    <dd className="font-semibold text-content-primary">{user?.email}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-content-muted">Phone</dt>
                    <dd className="font-semibold text-content-primary">{profile?.phone || 'Not provided'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-content-muted">Bio</dt>
                    <dd className="max-w-[200px] text-right font-semibold text-content-primary">
                      {profile?.bio || 'Not added'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card">
                <h3 className="border-b border-border-subtle pb-2.5 text-sm font-bold text-content-primary">
                  University & Academic Details
                </h3>
                <dl className="mt-3 space-y-2.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-content-muted">University</dt>
                    <dd className="font-semibold text-content-primary">{profile?.university_name || 'Not set'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-content-muted">Degree programme</dt>
                    <dd className="font-semibold text-content-primary">{profile?.degree_program || 'Not set'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-content-muted">Academic year</dt>
                    <dd className="font-semibold text-content-primary">{profile?.academic_year || 'Not set'}</dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface-card p-5 shadow-card">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent-wash text-accent-text">
                  <Briefcase className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs text-content-muted">Selected Career Role</p>
                  <p className="text-sm font-bold text-content-primary">
                    {profile?.selected_career_role_title || 'QA Engineer (Pending Selection)'}
                  </p>
                </div>
              </div>
              <Button variant="secondary" size="sm" onClick={() => navigate('/career-role')}>
                Change Role
              </Button>
            </div>
          </div>
        </div>

        {/* Account Settings */}
        <div className="rounded-xl border border-border-subtle bg-surface-card p-6 shadow-card">
          <h2 className="text-base font-bold text-content-primary">Account Settings</h2>
          <div className="mt-4 divide-y divide-border-subtle">
            <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <div>
                <p className="text-sm font-semibold text-content-primary">Appearance Theme</p>
                <p className="text-xs text-content-muted">Switch cleanly between Light Mode and Dark Mode across all pages.</p>
              </div>
              <ThemeToggle />
            </div>

            <div className="flex items-center justify-between gap-3 py-3.5">
              <div>
                <p className="text-sm font-semibold text-content-primary">Email notifications</p>
                <p className="text-xs text-content-muted">Reminders about assessments and roadmap activities</p>
              </div>
              <input
                type="checkbox"
                aria-label="Email notifications"
                checked={prefs?.email_notifications ?? true}
                onChange={(e) => void handleTogglePreference('email_notifications', e.target.checked)}
                className="h-5 w-5 accent-accent"
              />
            </div>

            <div className="flex items-center justify-between gap-3 py-3.5">
              <div>
                <p className="text-sm font-semibold text-content-primary">Assessment reminders</p>
                <p className="text-xs text-content-muted">Nudge to finish paused or pending skill assessments</p>
              </div>
              <input
                type="checkbox"
                aria-label="Assessment reminders"
                checked={prefs?.assessment_reminders ?? true}
                onChange={(e) => void handleTogglePreference('assessment_reminders', e.target.checked)}
                className="h-5 w-5 accent-accent"
              />
            </div>

            <div className="flex items-center justify-between gap-3 py-3.5">
              <div>
                <p className="text-sm font-semibold text-content-primary">Daily streak reminders</p>
                <p className="text-xs text-content-muted">A friendly nudge to keep your learning streak going</p>
              </div>
              <input
                type="checkbox"
                aria-label="Daily streak reminders"
                checked={prefs?.roadmap_reminders ?? true}
                onChange={(e) => void handleTogglePreference('roadmap_reminders', e.target.checked)}
                className="h-5 w-5 accent-accent"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button variant="secondary" leftIcon={<Lock className="h-4 w-4" />} onClick={() => setPasswordOpen(true)}>
              Change Password
            </Button>
            <Button
              variant="secondary"
              leftIcon={<LogOut className="h-4 w-4" />}
              onClick={async () => {
                await logout()
                navigate('/login')
              }}
            >
              Log Out
            </Button>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Modal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Profile"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button type="submit" form="edit-profile-form" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </Button>
          </>
        }
      >
        <form id="edit-profile-form" onSubmit={handleSaveProfile} className="space-y-3">
          <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          <Input label="University" value={university} onChange={(e) => setUniversity(e.target.value)} />
          <Input label="Degree Programme" value={degree} onChange={(e) => setDegree(e.target.value)} />
          <Input label="Academic Year" value={year} onChange={(e) => setYear(e.target.value)} />
          <Input label="Student Registration ID" value={studentId} onChange={(e) => setStudentId(e.target.value)} />
          <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <div>
            <label className="text-xs font-semibold text-content-secondary">Short Bio</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell us about your QA learning goals..."
              className="mt-1 w-full rounded-lg border border-border-subtle bg-surface-card p-2.5 text-xs text-content-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
            />
          </div>
        </form>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        isOpen={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        title="Change Password"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPasswordOpen(false)}>Cancel</Button>
            <Button type="submit" form="change-password-form" disabled={savingPassword || newPassword.length < 8}>
              {savingPassword ? 'Updating...' : 'Update Password'}
            </Button>
          </>
        }
      >
        <form id="change-password-form" onSubmit={handleChangePassword} className="space-y-3">
          <Input
            label="Current Password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <Input
            label="New Password (minimum 8 characters)"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
        </form>
      </Modal>
    </StudentShell>
  )
}

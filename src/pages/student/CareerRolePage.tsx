import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Briefcase, CheckCircle2, Lock } from 'lucide-react'
import { StudentShell } from '../../components/layout/StudentShell'
import { Button } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../services/apiClient'
import type { CareerRoleDTO, UserDTO } from '../../types/api'

export function CareerRolePage() {
  const { user, setUser } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [roles, setRoles] = useState<CareerRoleDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [selectingId, setSelectingId] = useState<number | null>(null)

  useEffect(() => {
    apiFetch<CareerRoleDTO[]>('/roles')
      .then(setRoles)
      .catch((err) => showToast(err instanceof Error ? err.message : 'Unable to load roles.', 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  const selectedRoleId = user?.profile?.selected_career_role_id

  const handleSelectRole = async (roleId: number) => {
    setSelectingId(roleId)
    try {
      const updated = await apiFetch<UserDTO>('/student/career-role', {
        method: 'POST',
        body: JSON.stringify({ career_role_id: roleId }),
      })
      setUser(updated)
      showToast('QA Engineer pathway selected! Let’s review your assessment.', 'success')
      navigate('/assessment')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to select career role.', 'error')
    } finally {
      setSelectingId(null)
    }
  }

  const activeRoles = roles.filter((r) => r.status === 'active' && r.is_active)
  const plannedRoles = roles.filter((r) => r.status !== 'active' || !r.is_active)

  return (
    <StudentShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-content-primary sm:text-3xl">
            Choose your career role 💼
          </h1>
          <p className="mt-1 text-sm text-content-secondary">
            Pick the IT role you want to prepare for. CareerMate currently supports the QA Engineer pathway.
          </p>
        </div>

        {loading ? (
          <div className="h-56 animate-pulse rounded-[20px] bg-surface-muted" />
        ) : (
          <>
            {activeRoles.map((role) => {
              const isSelected = selectedRoleId === role.id
              return (
                <div
                  key={role.id}
                  className="rounded-[22px] border-2 border-[#6542C8] bg-surface p-6 shadow-card dark:border-[#9B7AEA]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E9DFFF] text-[#6542C8] dark:bg-[#2F2957] dark:text-[#C5B3FF]">
                        <Briefcase className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="text-xl font-extrabold text-content-primary">{role.title}</h2>
                        <p className="text-xs text-content-muted">
                          {role.category_count} competency categories · {role.skill_count} tracked skills
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#FFF0C2] px-3 py-1 text-xs font-bold text-[#7A5900] dark:bg-[#3D3522] dark:text-[#FFF0C2]">
                      ✨ Featured · Available now
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-content-secondary">
                    {role.description}
                  </p>

                  <div className="mt-5">
                    <p className="text-xs font-bold text-content-primary">Relevant skill categories</p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {role.categories.map((cat) => (
                        <span
                          key={cat.id}
                          className="rounded-full bg-[#E9DFFF]/80 px-3 py-1.5 text-xs font-semibold text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]"
                        >
                          ✓ {cat.name}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Button
                      onClick={() => handleSelectRole(role.id)}
                      disabled={selectingId === role.id}
                      leftIcon={isSelected ? <CheckCircle2 className="h-4 w-4" /> : undefined}
                    >
                      {selectingId === role.id
                        ? 'Saving Selection...'
                        : isSelected
                          ? 'Selected Role · Continue to Assessment'
                          : 'Select Role'}
                    </Button>
                  </div>
                </div>
              )
            })}

            <div>
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-content-muted">
                Planned Future Pathways (Architecture Ready)
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {plannedRoles.map((role) => (
                  <div
                    key={role.id}
                    className="flex flex-col justify-between rounded-[18px] border border-border-subtle bg-surface/70 p-5 opacity-80 shadow-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-surface-muted text-content-muted">
                          <Lock className="h-4 w-4" />
                        </span>
                        <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-semibold text-content-muted">
                          Coming soon
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-bold text-content-primary">{role.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-content-muted">
                        {role.description || 'Not implemented yet — architecture supports adding this pathway later.'}
                      </p>
                    </div>
                    <Button variant="secondary" size="sm" disabled fullWidth className="mt-4">
                      Select Role
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </StudentShell>
  )
}

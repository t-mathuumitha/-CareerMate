import React, { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  Briefcase,
  CheckSquare,
  ClipboardList,
  Cpu,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { ThemeToggle } from '../ui'

interface AdminShellProps {
  children: React.ReactNode
}

const ADMIN_NAV = [
  { path: '/admin', label: 'Admin Dashboard', icon: <LayoutDashboard className="h-4 w-4" />, exact: true },
  { path: '/admin/roles', label: 'Career Role Management', icon: <Briefcase className="h-4 w-4" /> },
  { path: '/admin/job-descriptions', label: 'Job Description Management', icon: <FileText className="h-4 w-4" /> },
  { path: '/admin/skill-extraction', label: 'Skill Extraction', icon: <Cpu className="h-4 w-4" /> },
  { path: '/admin/skill-approval', label: 'Skill Review & Approval', icon: <CheckSquare className="h-4 w-4" /> },
  { path: '/admin/assessments', label: 'Assessment Management', icon: <ClipboardList className="h-4 w-4" /> },
  { path: '/admin/resources', label: 'Learning Resource Management', icon: <BookOpen className="h-4 w-4" /> },
  { path: '/admin/students', label: 'Student Accounts', icon: <Users className="h-4 w-4" /> },
]

export function AdminShell({ children }: AdminShellProps) {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [quickSearch, setQuickSearch] = useState('')

  const isActive = (path: string, exact?: boolean) =>
    exact ? location.pathname === path : location.pathname.startsWith(path)

  const handleNav = (path: string) => {
    navigate(path)
    setDrawerOpen(false)
  }

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!quickSearch.trim()) return
    navigate(`/admin/students?q=${encodeURIComponent(quickSearch.trim())}`)
  }

  const renderDarkSidebar = (isDrawer: boolean) => (
    <div className="flex h-full flex-col justify-between bg-surface-admin-sidebar p-4 text-[#F4F1E8]">
      <div>
        <div className="flex items-center justify-between px-2 py-2">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-editorial inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#EBD6A5] text-base font-semibold text-[#20352C]">
                C
              </span>
              <span className="font-editorial text-lg font-semibold tracking-tight text-[#F4F1E8]">
                CareerMate
              </span>
            </div>
            <p className="mt-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#83A98C]">
              Admin Console
            </p>
          </div>
          {isDrawer && (
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close admin menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#E3EDE6] hover:bg-white/10 lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav aria-label={isDrawer ? 'Admin Mobile Navigation' : 'Admin Sidebar'} className="mt-6 flex flex-col gap-0.5">
          {ADMIN_NAV.map((item) => {
            const active = isActive(item.path, item.exact)
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNav(item.path)}
                className={`flex min-h-[40px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition ${
                  active
                    ? 'bg-[#174B3A] font-semibold text-[#FFFFFF] ring-1 ring-[#D6AD62]/35'
                    : 'text-[#E3EDE6]/85 hover:bg-white/10 hover:text-[#FFFFFF]'
                }`}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </button>
            )
          })}
        </nav>
      </div>

      <div className="mt-6 border-t border-white/12 pt-4">
        <div className="flex items-center gap-2.5 px-1">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#174B3A] text-xs font-semibold text-[#EBD6A5] ring-1 ring-[#D6AD62]/40">
            AD
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#F4F1E8]">{user?.full_name || 'Admin User'}</p>
            <p className="truncate text-[11px] text-[#E3EDE6]/70">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            await logout()
            navigate('/admin/login')
          }}
          className="mt-3 flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 text-xs font-semibold text-[#F4F1E8] transition hover:bg-white/10"
        >
          <LogOut className="h-3.5 w-3.5" /> Log Out
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-surface-main text-content-primary">
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        <aside className="hidden w-[256px] shrink-0 lg:block">
          <div className="sticky top-0 h-screen overflow-y-auto">{renderDarkSidebar(false)}</div>
        </aside>

        {drawerOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-[#101B16]/65 backdrop-blur-[2px]"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-50 h-full w-[275px] max-w-[84vw] overflow-y-auto shadow-float">
              {renderDarkSidebar(true)}
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border-subtle bg-surface-sidebar/95 px-4 py-2.5 backdrop-blur-sm sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open admin menu"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-card text-content-primary lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <form onSubmit={handleQuickSearch} className="relative hidden max-w-sm flex-1 sm:block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-content-muted" />
                <input
                  type="search"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Search student name or email..."
                  className="h-10 w-full rounded-lg border border-border-subtle bg-surface-card pl-9 pr-4 text-xs text-content-primary placeholder:text-content-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
                />
              </form>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <ThemeToggle />
              <div className="hidden rounded-md border border-border-subtle bg-sage-wash px-2.5 py-1 text-[11px] font-semibold text-sage-ink sm:inline-block">
                QA Engineer Framework
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 pb-10 pt-5 sm:px-6 lg:px-8 lg:pt-7">{children}</main>
        </div>
      </div>
    </div>
  )
}

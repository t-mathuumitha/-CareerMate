import React, { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  ChevronDown,
  ClipboardCheck,
  Compass,
  FileSearch,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  MessageSquareText,
  NotebookPen,
  Search,
  Settings,
  User,
  X,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { Logo, SidebarNavItem, ThemeToggle } from '../ui'

interface StudentShellProps {
  children: React.ReactNode
}

const STUDENT_NAV = [
  { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { path: '/career-role', label: 'Career Role', icon: <Briefcase className="h-4 w-4" /> },
  { path: '/assessment', label: 'Skill Assessment', icon: <ClipboardCheck className="h-4 w-4" /> },
  { path: '/skill-gap', label: 'Skill Gap Analysis', icon: <Search className="h-4 w-4" /> },
  { path: '/roadmap', label: 'Learning Roadmap', icon: <Map className="h-4 w-4" /> },
  { path: '/resume-analyzer', label: 'AI Resume Analyzer', icon: <FileSearch className="h-4 w-4" /> },
  { path: '/mock-interview', label: 'AI Mock Interview', icon: <MessageSquareText className="h-4 w-4" /> },
  { path: '/resources', label: 'Learning Resources', icon: <BookOpen className="h-4 w-4" /> },
  { path: '/notes', label: 'Study Notes', icon: <NotebookPen className="h-4 w-4" /> },
  { path: '/reports', label: 'Progress & Reports', icon: <BarChart3 className="h-4 w-4" /> },
  { path: '/profile', label: 'My Profile', icon: <User className="h-4 w-4" /> },
  { path: '/settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
]

const MOBILE_BOTTOM_TABS = [
  { path: '/dashboard', label: 'Home', icon: <LayoutDashboard className="h-4 w-4" /> },
  { path: '/assessment', label: 'Assess', icon: <ClipboardCheck className="h-4 w-4" /> },
  { path: '/skill-gap', label: 'Gaps', icon: <Search className="h-4 w-4" /> },
  { path: '/roadmap', label: 'Roadmap', icon: <Compass className="h-4 w-4" /> },
  { path: '/profile', label: 'Profile', icon: <User className="h-4 w-4" /> },
]

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return name.slice(0, 2).toUpperCase() || 'CM'
}

export function StudentShell({ children }: StudentShellProps) {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)

  const profile = user?.profile
  const xpTotal = profile?.xp_total ?? 0
  const level = profile?.current_level ?? 1
  const streak = profile?.streak_days ?? 0
  const firstName = user?.full_name.split(/\s+/)[0] || 'Student'

  const isRouteActive = (path: string) =>
    location.pathname === path || (path !== '/dashboard' && location.pathname.startsWith(`${path}/`))

  const handleGo = (path: string) => {
    navigate(path)
    setDrawerOpen(false)
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const renderSidebar = (isDrawer: boolean) => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between px-2 py-2">
          <Logo size="md" />
          {isDrawer && (
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-content-muted hover:bg-surface-muted lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav aria-label={isDrawer ? 'Mobile Drawer Navigation' : 'Primary Sidebar'} className="mt-6 flex flex-col gap-1">
          {STUDENT_NAV.map((item) => (
            <SidebarNavItem
              key={item.path}
              label={item.label}
              icon={item.icon}
              active={isRouteActive(item.path)}
              onClick={() => handleGo(item.path)}
            />
          ))}
        </nav>
      </div>

      <div className="mt-6 rounded-[16px] border border-border-subtle bg-[#E9DFFF] p-3.5 text-xs dark:bg-[#2F2957]">
        <div className="font-bold text-[#6542C8] dark:text-[#D5C7FF]">
          ⚡ {xpTotal.toLocaleString()} XP
        </div>
        <div className="mt-1 font-semibold text-[#242344] dark:text-[#F5F3FF]">
          🔥 {streak}-day streak
        </div>
        <div className="mt-1 flex items-center gap-1 text-[11px] text-[#4E4C73] dark:text-[#C9C5E3]">
          <Award className="h-3.5 w-3.5 text-[#6542C8] dark:text-[#B49BFF]" />
          <span>Level {level} · {profile?.selected_career_role_title || 'Choose Role'}</span>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-surface-main text-content-primary">
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        <aside className="hidden w-[250px] shrink-0 border-r border-border-subtle bg-surface-sidebar lg:block">
          <div className="sticky top-0 h-screen overflow-y-auto">{renderSidebar(false)}</div>
        </aside>

        {drawerOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-[#242344]/50 backdrop-blur-sm"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <aside
              aria-label="Mobile Navigation Drawer"
              className="relative z-50 h-full w-[270px] max-w-[82vw] overflow-y-auto border-r border-border-subtle bg-surface-sidebar shadow-float"
            >
              {renderSidebar(true)}
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border-subtle bg-surface-sidebar/95 px-3 py-3 backdrop-blur-sm sm:gap-3 sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface text-content-primary hover:bg-surface-muted lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="shrink-0 lg:hidden">
                <Logo size="sm" />
              </div>
              <p className="hidden truncate text-sm font-semibold text-content-primary md:block">
                Welcome back, {firstName} 👋
              </p>
            </div>

            <div className="relative flex shrink-0 items-center gap-2 sm:gap-2.5">
              <ThemeToggle />

              <div className="relative">
                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={() => {
                    setNotifOpen((prev) => !prev)
                    setMenuOpen(false)
                  }}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-[#FFF0C2] text-[#7A5900] transition hover:brightness-95 dark:bg-[#3D3522] dark:text-[#FFF0C2]"
                >
                  <Bell className="h-4 w-4" />
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-border-subtle bg-surface-elevated p-4 shadow-float">
                    <p className="text-xs font-bold uppercase tracking-wide text-content-muted">Readiness Updates</p>
                    <ul className="mt-2.5 space-y-2 text-xs text-content-secondary">
                      <li>
                        {profile?.selected_career_role_title
                          ? `Active pathway: ${profile.selected_career_role_title} (Level ${level}, ${xpTotal} XP)`
                          : 'Select QA Engineer in Career Role to begin your assessment.'}
                      </li>
                      <li>
                        {user?.badges && user.badges.length > 0
                          ? `Earned badges: ${user.badges.join(', ')}`
                          : 'Complete an assessment to earn your first readiness badge.'}
                      </li>
                      {streak > 0 && <li>Current learning streak: {streak} days</li>}
                    </ul>
                    <div className="mt-3 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false)
                          navigate('/assessment')
                        }}
                        className="text-xs font-semibold text-[#6542C8] hover:underline dark:text-[#B49BFF]"
                      >
                        Skill Assessment →
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false)
                          navigate('/roadmap')
                        }}
                        className="text-xs font-semibold text-[#6542C8] hover:underline dark:text-[#B49BFF]"
                      >
                        Roadmap →
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen((prev) => !prev)
                    setNotifOpen(false)
                  }}
                  className="flex min-h-[44px] items-center gap-2 rounded-full border border-border-subtle bg-surface px-2.5 py-1 text-left transition hover:bg-surface-muted"
                >
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#6542C8] text-xs font-bold text-white">
                    {getInitials(user?.full_name || 'Student')}
                  </span>
                  <span className="hidden max-w-[130px] truncate text-xs font-semibold text-content-primary sm:inline">
                    {user?.full_name}
                  </span>
                  <ChevronDown className="hidden h-3.5 w-3.5 text-content-muted sm:inline" />
                </button>
                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-2xl border border-border-subtle bg-surface-elevated p-2 shadow-float">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        navigate('/profile')
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-content-primary hover:bg-surface-muted"
                    >
                      <User className="h-3.5 w-3.5" /> My Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        navigate('/settings')
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-content-primary hover:bg-surface-muted"
                    >
                      <Settings className="h-3.5 w-3.5" /> Settings
                    </button>
                    <hr className="my-1 border-border-subtle" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Log Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 pb-24 pt-5 sm:px-6 md:pb-10 lg:px-8 lg:pt-6">
            {children}
          </main>
        </div>
      </div>

      {/* Page 11 mobile sticky 5-tab bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-border-subtle bg-surface-sidebar/95 px-1 py-1.5 backdrop-blur-md md:hidden"
      >
        {MOBILE_BOTTOM_TABS.map((tab) => {
          const active = isRouteActive(tab.path)
          return (
            <button
              key={tab.path}
              type="button"
              onClick={() => handleGo(tab.path)}
              className={`flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-semibold transition-colors ${
                active
                  ? 'bg-[#E9DFFF] text-[#6542C8] dark:bg-[#2F2957] dark:text-[#D5C7FF]'
                  : 'text-content-muted hover:text-content-primary'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}

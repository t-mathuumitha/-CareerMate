import React, { useState } from 'react'
import {
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  ClipboardCheck,
  Compass,
  LayoutDashboard,
  Map,
  Menu,
  Search,
  Settings,
  User,
  X,
} from 'lucide-react'
import { Logo, SidebarNavItem, ThemeToggle } from '../ui'

interface FoundationShellProps {
  activeNav: string
  onSelectNav: (key: string) => void
  children: React.ReactNode
}

const SIDEBAR_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { key: 'career-role', label: 'Career Role', icon: <Briefcase className="h-4 w-4" /> },
  { key: 'assessment', label: 'Skill Assessment', icon: <ClipboardCheck className="h-4 w-4" /> },
  { key: 'skill-gap', label: 'Skill Gap Analysis', icon: <Search className="h-4 w-4" /> },
  { key: 'roadmap', label: 'Learning Roadmap', icon: <Map className="h-4 w-4" /> },
  { key: 'resources', label: 'Learning Resources', icon: <BookOpen className="h-4 w-4" /> },
  { key: 'reports', label: 'Progress & Reports', icon: <BarChart3 className="h-4 w-4" /> },
  { key: 'profile', label: 'My Profile', icon: <User className="h-4 w-4" /> },
  { key: 'settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
]

const MOBILE_BOTTOM_TABS = [
  { key: 'dashboard', label: 'Home', icon: <LayoutDashboard className="h-4 w-4" /> },
  { key: 'assessment', label: 'Assess', icon: <ClipboardCheck className="h-4 w-4" /> },
  { key: 'skill-gap', label: 'Gaps', icon: <Search className="h-4 w-4" /> },
  { key: 'roadmap', label: 'Roadmap', icon: <Compass className="h-4 w-4" /> },
  { key: 'profile', label: 'Profile', icon: <User className="h-4 w-4" /> },
]

export function FoundationShell({
  activeNav,
  onSelectNav,
  children,
}: FoundationShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)

  const handleNavClick = (key: string) => {
    onSelectNav(key)
    setDrawerOpen(false)
  }

  const renderSidebarContent = (showCloseButton: boolean, navLabel: string) => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between px-2 py-2">
          <Logo size="md" />
          {showCloseButton && (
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

        <nav aria-label={navLabel} className="mt-6 flex flex-col gap-1">
          {SIDEBAR_ITEMS.map((item) => (
            <SidebarNavItem
              key={item.key}
              label={item.label}
              icon={item.icon}
              active={activeNav === item.key}
              onClick={() => handleNavClick(item.key)}
            />
          ))}
        </nav>
      </div>

      {/* Gamification summary card matching Figma Page 04 bottom-left widget */}
      <div className="mt-6 rounded-[16px] border border-border-subtle bg-[#E9DFFF] p-3.5 text-xs dark:bg-[#2F2957]">
        <div className="flex items-center gap-1.5 font-bold text-[#6542C8] dark:text-[#D5C7FF]">
          <span>⚡ 1,240 XP</span>
        </div>
        <div className="mt-1 font-semibold text-[#242344] dark:text-[#F5F3FF]">
          🔥 5-day streak
        </div>
        <div className="mt-1 flex items-center gap-1 text-[11px] text-[#4E4C73] dark:text-[#C9C5E3]">
          <Award className="h-3.5 w-3.5 text-[#6542C8] dark:text-[#B49BFF]" />
          <span>Level 4 · Skill Explorer</span>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-surface-main text-content-primary">
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-[250px] shrink-0 border-r border-border-subtle bg-surface-sidebar lg:block">
          <div className="sticky top-0 h-screen overflow-y-auto">
            {renderSidebarContent(false, 'Primary Sidebar')}
          </div>
        </aside>

        {/* Tablet & Mobile Slide-Over Drawer */}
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
              {renderSidebarContent(true, 'Mobile Drawer Navigation')}
            </aside>
          </div>
        )}

        {/* Main Content Column */}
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
              <p className="hidden truncate text-sm font-medium text-content-secondary md:block">
                Purple Bloom Design System · <span className="font-semibold text-[#6542C8] dark:text-[#B49BFF]">Phase 1 Foundation</span>
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              <ThemeToggle />
              <div className="flex min-h-[44px] items-center gap-2 rounded-full border border-border-subtle bg-surface px-2.5 py-1">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#6542C8] text-xs font-bold text-white">
                  NP
                </span>
                <span className="hidden text-xs font-semibold text-content-primary sm:inline">
                  Sample Preview
                </span>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 pb-24 pt-5 sm:px-6 md:pb-10 lg:px-8 lg:pt-6">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar matching Figma Page 11 (375px–767px) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-border-subtle bg-surface-sidebar/95 px-1 py-1.5 backdrop-blur-md md:hidden"
      >
        {MOBILE_BOTTOM_TABS.map((tab) => {
          const isActive = activeNav === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleNavClick(tab.key)}
              className={`flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-semibold transition-colors ${
                isActive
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

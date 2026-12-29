import React from 'react'

interface SidebarNavItemProps {
  label: string
  icon: React.ReactNode
  active?: boolean
  darkSidebar?: boolean
  onClick?: () => void
}

export function SidebarNavItem({
  label,
  icon,
  active = false,
  darkSidebar = false,
  onClick,
}: SidebarNavItemProps) {
  const baseClasses =
    'flex min-h-[44px] w-full items-center gap-3 rounded-[12px] px-3.5 py-2.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6542C8]'

  const stateClasses = active
    ? 'bg-gradient-to-r from-[#6542C8] to-[#7D5BE0] text-white shadow-sm'
    : darkSidebar
      ? 'text-slate-200 hover:bg-white/10 hover:text-white'
      : 'text-content-secondary hover:bg-[#E9DFFF]/50 hover:text-[#6542C8] dark:hover:bg-[#2F2957] dark:hover:text-[#D5C7FF]'

  return (
    <button type="button" onClick={onClick} className={`${baseClasses} ${stateClasses}`}>
      <span className="inline-flex shrink-0" aria-hidden="true">
        {icon}
      </span>
      <span className="truncate">{label}</span>
    </button>
  )
}

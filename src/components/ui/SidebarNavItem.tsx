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
    'flex min-h-[40px] w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'

  const stateClasses = active
    ? darkSidebar
      ? 'bg-[#174B3A] text-[#FFFFFF] font-semibold ring-1 ring-[#D6AD62]/35'
      : 'bg-accent text-[#FFFFFF] font-semibold'
    : darkSidebar
      ? 'text-[#E3EDE6]/85 hover:bg-white/10 hover:text-[#FFFFFF]'
      : 'text-content-secondary hover:bg-sage-wash/75 hover:text-content-primary'

  return (
    <button type="button" onClick={onClick} className={`${baseClasses} ${stateClasses}`}>
      <span className="inline-flex shrink-0" aria-hidden="true">
        {icon}
      </span>
      <span className="truncate">{label}</span>
    </button>
  )
}

export type CompetencyStatus =
  | 'strong'
  | 'good'
  | 'needs_improvement'
  | 'missing_skill'
  | 'not_yet_assessed'
  | 'completed'
  | 'in_progress'
  | 'upcoming'
  | 'active'
  | 'planned'
  | 'approved'
  | 'pending_review'
  | 'needs_correction'
  | 'available'
  | 'under_review'
  | 'unavailable'

interface StatusBadgeProps {
  status: CompetencyStatus
  label?: string
  className?: string
}

const STATUS_META: Record<CompetencyStatus, { label: string; classes: string }> = {
  strong: {
    label: 'Strong',
    classes:
      'bg-[#D9F4E8] text-[#175A3E] dark:bg-emerald-500/20 dark:text-emerald-200 border border-transparent',
  },
  good: {
    label: 'Good',
    classes:
      'bg-[#B9C8FF] text-[#242344] dark:bg-indigo-400/25 dark:text-indigo-100 border border-transparent',
  },
  needs_improvement: {
    label: 'Needs Improvement',
    classes:
      'bg-[#FFF0C2] text-[#6B4F00] dark:bg-amber-400/20 dark:text-amber-200 border border-transparent',
  },
  missing_skill: {
    label: 'Missing Skill',
    classes:
      'bg-[#E9DFFF] text-[#4D2EA8] dark:bg-purple-500/25 dark:text-purple-100 border border-transparent',
  },
  not_yet_assessed: {
    label: 'Not Yet Assessed',
    classes:
      'bg-transparent text-content-muted border border-dashed border-[#9B7AEA]/60 dark:border-[#9B7AEA]/50',
  },
  completed: {
    label: 'Completed',
    classes:
      'bg-[#D9F4E8] text-[#175A3E] dark:bg-emerald-500/20 dark:text-emerald-200 border border-transparent',
  },
  in_progress: {
    label: 'In progress',
    classes:
      'bg-[#B9C8FF] text-[#242344] dark:bg-indigo-400/25 dark:text-indigo-100 border border-transparent',
  },
  upcoming: {
    label: 'Upcoming',
    classes:
      'bg-[#E9DFFF]/70 text-[#5C4B8A] dark:bg-[#2F2957] dark:text-[#C9C5E3] border border-transparent',
  },
  active: {
    label: 'Active',
    classes:
      'bg-[#D9F4E8] text-[#175A3E] dark:bg-emerald-500/20 dark:text-emerald-200 border border-transparent',
  },
  planned: {
    label: 'Planned',
    classes:
      'bg-[#E9DFFF]/80 text-[#5C4B8A] dark:bg-[#2F2957] dark:text-[#C9C5E3] border border-transparent',
  },
  approved: {
    label: 'Approved',
    classes:
      'bg-[#D9F4E8] text-[#175A3E] dark:bg-emerald-500/20 dark:text-emerald-200 border border-transparent',
  },
  pending_review: {
    label: 'Pending Review',
    classes:
      'bg-[#FFF0C2] text-[#6B4F00] dark:bg-amber-400/20 dark:text-amber-200 border border-transparent',
  },
  needs_correction: {
    label: 'Needs Correction',
    classes:
      'bg-[#B9C8FF] text-[#242344] dark:bg-indigo-400/25 dark:text-indigo-100 border border-transparent',
  },
  available: {
    label: 'Available',
    classes:
      'bg-[#D9F4E8] text-[#175A3E] dark:bg-emerald-500/20 dark:text-emerald-200 border border-transparent',
  },
  under_review: {
    label: 'Under review',
    classes:
      'bg-[#FFF0C2] text-[#6B4F00] dark:bg-amber-400/20 dark:text-amber-200 border border-transparent',
  },
  unavailable: {
    label: 'Unavailable',
    classes:
      'bg-[#E9DFFF] text-[#4D2EA8] dark:bg-purple-500/25 dark:text-purple-100 border border-transparent',
  },
}

export function StatusBadge({ status, label, className = '' }: StatusBadgeProps) {
  const meta = STATUS_META[status]

  return (
    <span
      className={`inline-flex max-w-full items-center whitespace-normal rounded-full px-3 py-1.5 text-center text-xs font-semibold leading-tight sm:whitespace-nowrap sm:py-1 sm:leading-none ${meta.classes} ${className}`}
    >
      {label ?? meta.label}
    </span>
  )
}

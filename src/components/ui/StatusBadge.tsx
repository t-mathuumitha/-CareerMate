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
      'bg-[#E3EDE6] text-[#174B3A] border border-[#C2D6C8] dark:bg-[#21372E] dark:text-[#C7DDD0] dark:border-[#345447]',
  },
  good: {
    label: 'Good',
    classes:
      'bg-[#ECF2EE] text-[#2A5444] border border-[#CFDCD3] dark:bg-[#1E322A] dark:text-[#B9D2C4] dark:border-[#304A3F]',
  },
  needs_improvement: {
    label: 'Needs Improvement',
    classes:
      'bg-[#F7EED7] text-[#6C4E12] border border-[#EBD6A5] dark:bg-[#342C1C] dark:text-[#EBD6A5] dark:border-[#52452B]',
  },
  missing_skill: {
    label: 'Missing Skill',
    classes:
      'bg-[#F8E9EA] text-[#842632] border border-[#E4BFC3] dark:bg-[#382023] dark:text-[#F0C2C7] dark:border-[#5A3237]',
  },
  not_yet_assessed: {
    label: 'Not Yet Assessed',
    classes:
      'bg-transparent text-content-muted border border-dashed border-[#83A98C] dark:border-[#83A98C]/60',
  },
  completed: {
    label: 'Completed',
    classes:
      'bg-[#E3EDE6] text-[#174B3A] border border-[#C2D6C8] dark:bg-[#21372E] dark:text-[#C7DDD0] dark:border-[#345447]',
  },
  in_progress: {
    label: 'In progress',
    classes:
      'bg-[#ECF2EE] text-[#2A5444] border border-[#CFDCD3] dark:bg-[#1E322A] dark:text-[#B9D2C4] dark:border-[#304A3F]',
  },
  upcoming: {
    label: 'Upcoming',
    classes:
      'bg-[#EAE6DA] text-[#3E554B] border border-[#D6D0C2] dark:bg-[#1D2F27] dark:text-[#CFD8D1] dark:border-[#32493F]',
  },
  active: {
    label: 'Active',
    classes:
      'bg-[#E3EDE6] text-[#174B3A] border border-[#C2D6C8] dark:bg-[#21372E] dark:text-[#C7DDD0] dark:border-[#345447]',
  },
  planned: {
    label: 'Planned',
    classes:
      'bg-[#EAE6DA] text-[#3E554B] border border-[#D6D0C2] dark:bg-[#1D2F27] dark:text-[#CFD8D1] dark:border-[#32493F]',
  },
  approved: {
    label: 'Approved',
    classes:
      'bg-[#E3EDE6] text-[#174B3A] border border-[#C2D6C8] dark:bg-[#21372E] dark:text-[#C7DDD0] dark:border-[#345447]',
  },
  pending_review: {
    label: 'Pending Review',
    classes:
      'bg-[#F7EED7] text-[#6C4E12] border border-[#EBD6A5] dark:bg-[#342C1C] dark:text-[#EBD6A5] dark:border-[#52452B]',
  },
  needs_correction: {
    label: 'Needs Correction',
    classes:
      'bg-[#ECF2EE] text-[#2A5444] border border-[#CFDCD3] dark:bg-[#1E322A] dark:text-[#B9D2C4] dark:border-[#304A3F]',
  },
  available: {
    label: 'Available',
    classes:
      'bg-[#E3EDE6] text-[#174B3A] border border-[#C2D6C8] dark:bg-[#21372E] dark:text-[#C7DDD0] dark:border-[#345447]',
  },
  under_review: {
    label: 'Under review',
    classes:
      'bg-[#F7EED7] text-[#6C4E12] border border-[#EBD6A5] dark:bg-[#342C1C] dark:text-[#EBD6A5] dark:border-[#52452B]',
  },
  unavailable: {
    label: 'Unavailable',
    classes:
      'bg-[#F8E9EA] text-[#842632] border border-[#E4BFC3] dark:bg-[#382023] dark:text-[#F0C2C7] dark:border-[#5A3237]',
  },
}

export function StatusBadge({ status, label, className = '' }: StatusBadgeProps) {
  const meta = STATUS_META[status]

  return (
    <span
      className={`inline-flex max-w-full items-center whitespace-normal rounded-md px-2 py-0.5 text-center text-[11px] font-semibold leading-tight sm:whitespace-nowrap sm:py-1 sm:leading-none ${meta.classes} ${className}`}
    >
      {label ?? meta.label}
    </span>
  )
}

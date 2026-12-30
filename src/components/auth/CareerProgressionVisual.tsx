import { BookOpen, ClipboardCheck, TrendingUp, Trophy } from 'lucide-react'

const STEPS = [
  {
    label: 'Assess',
    Icon: ClipboardCheck,
    widthClass: 'w-[54%] sm:w-[48%]',
    offsetClass: 'ml-0',
    zIndex: 'z-40',
    faceStyle:
      'from-[#1F5E49]/95 via-[#174B3A]/94 to-[#123B2E]/96 dark:from-[#266E56]/95 dark:via-[#1C5542]/94 dark:to-[#133A2D]/96',
    heightClass: 'h-12 sm:h-14',
  },
  {
    label: 'Learn',
    Icon: BookOpen,
    widthClass: 'w-[54%] sm:w-[48%]',
    offsetClass: 'ml-[15%] sm:ml-[17%]',
    zIndex: 'z-30',
    faceStyle:
      'from-[#266852]/92 via-[#1B5340]/92 to-[#154132]/94 dark:from-[#2E7A61]/92 dark:via-[#215E4A]/92 dark:to-[#164133]/94',
    heightClass: 'h-12 sm:h-14',
  },
  {
    label: 'Improve',
    Icon: TrendingUp,
    widthClass: 'w-[54%] sm:w-[48%]',
    offsetClass: 'ml-[30%] sm:ml-[34%]',
    zIndex: 'z-20',
    faceStyle:
      'from-[#2E745B]/90 via-[#215C47]/90 to-[#174B3A]/92 dark:from-[#36856A]/90 dark:via-[#266952]/90 dark:to-[#1A4E3C]/92',
    heightClass: 'h-12 sm:h-14',
  },
  {
    label: 'Achieve',
    Icon: Trophy,
    widthClass: 'w-[54%] sm:w-[48%]',
    offsetClass: 'ml-[45%] sm:ml-[50%]',
    zIndex: 'z-10',
    faceStyle:
      'from-[#378268]/88 via-[#25654E]/90 to-[#174B3A]/94 dark:from-[#3E9476]/88 dark:via-[#2B7359]/90 dark:to-[#1D5441]/94',
    heightClass: 'h-12 sm:h-14',
  },
] as const

/**
 * Full-bleed curved Alabaster, Soft Emerald, Deep Emerald & Warm Gold background ribbons
 * for the login screen — strictly aligned with CareerMate's Emerald Growth palette.
 */
export function EmeraldBackgroundCurves() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id="cm-curve-soft" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#83A98C" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#83A98C" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="cm-curve-emerald" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#174B3A" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#20352C" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id="cm-curve-gold" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#D6AD62" stopOpacity="0.0" />
            <stop offset="48%" stopColor="#EBD6A5" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#D6AD62" stopOpacity="0.12" />
          </linearGradient>
        </defs>

        <path
          d="M 650,-40 C 560,240 420,460 120,640 L -80,760 L -80,960 L 1520,960 L 1520,-40 Z"
          fill="url(#cm-curve-soft)"
        />
        <path
          d="M 860,-40 C 730,220 710,490 920,640 C 1100,765 1300,760 1500,660 L 1500,-40 Z"
          fill="#83A98C"
          fillOpacity="0.28"
        />
        <path
          d="M 1015,-40 C 835,165 785,430 960,615 C 1110,775 1310,805 1520,730 L 1520,940 L 660,940 C 760,825 895,770 1030,720 C 815,530 780,235 900,-40 Z"
          fill="url(#cm-curve-emerald)"
        />
        <path
          d="M 1190,940 C 1220,715 1340,565 1520,495 L 1520,940 Z"
          fill="#20352C"
          fillOpacity="0.92"
        />
        <path
          d="M -60,810 L 960,625 L 1060,940 L -60,940 Z"
          fill="#83A98C"
          fillOpacity="0.16"
        />
        <path
          d="M 790,745 C 880,690 950,600 960,460"
          fill="none"
          stroke="url(#cm-curve-gold)"
          strokeWidth="1.5"
        />
      </svg>

      <div
        className="absolute right-4 top-24 hidden h-28 w-16 opacity-35 lg:block"
        style={{
          backgroundImage: 'radial-gradient(#174B3A 1.75px, transparent 1.75px)',
          backgroundSize: '14px 14px',
        }}
      />
      <div
        className="absolute bottom-14 right-5 hidden h-24 w-12 opacity-25 lg:block"
        style={{
          backgroundImage: 'radial-gradient(#EBD6A5 1.5px, transparent 1.5px)',
          backgroundSize: '13px 13px',
        }}
      />
    </div>
  )
}

/**
 * 3D-inspired architectural illustration of ascending career steps
 * in Deep Emerald, Soft Emerald, Alabaster, and Warm/Pale Gold.
 */
export function CareerProgressionVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[460px] select-none pt-14 sm:pt-16">
      <svg
        viewBox="0 0 460 280"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="cm-arrow-bg" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#83A98C" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#174B3A" stopOpacity="0.22" />
          </linearGradient>
          <linearGradient id="cm-milestone-arc" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#D6AD62" stopOpacity="0.1" />
            <stop offset="48%" stopColor="#EBD6A5" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#D6AD62" stopOpacity="0.85" />
          </linearGradient>
          <filter id="cm-soft-gold" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <path
          d="M 18 228 L 88 158 L 76 146 L 122 138 L 114 184 L 102 172 L 32 242 Z"
          fill="url(#cm-arrow-bg)"
        />
        <path
          d="M 30 250 C 140 245, 215 215, 278 168 C 335 125, 368 96, 355 54"
          fill="none"
          stroke="url(#cm-milestone-arc)"
          strokeWidth="2.1"
          strokeLinecap="round"
          filter="url(#cm-soft-gold)"
        />
        <path
          d="M 105 262 C 250 256, 385 218, 435 135"
          fill="none"
          stroke="#EBD6A5"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          strokeDasharray="3 5"
        />
      </svg>

      {/* Top Opportunity Crest — Minimal 3D-inspired Deep Emerald & Warm Gold Mortarboard */}
      <div className="pointer-events-none absolute right-[8%] top-0 z-30 flex flex-col items-center sm:right-[10%]">
        <div
          className="absolute top-11 h-8 w-20 rounded-full bg-[#D6AD62]/30 blur-xl"
          aria-hidden="true"
        />
        <svg
          width="116"
          height="78"
          viewBox="0 0 116 78"
          fill="none"
          className="drop-shadow-[0_14px_20px_rgba(23,75,58,0.28)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="cm-cap-top" x1="16" y1="10" x2="96" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#266852" />
              <stop offset="55%" stopColor="#174B3A" />
              <stop offset="100%" stopColor="#0E2D23" />
            </linearGradient>
            <linearGradient id="cm-cap-band" x1="34" y1="32" x2="82" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#20352C" />
              <stop offset="55%" stopColor="#174B3A" />
              <stop offset="100%" stopColor="#0D271E" />
            </linearGradient>
            <linearGradient id="cm-gold-tassel" x1="88" y1="24" x2="96" y2="66" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#EBD6A5" />
              <stop offset="55%" stopColor="#D6AD62" />
              <stop offset="100%" stopColor="#B0873D" />
            </linearGradient>
          </defs>
          <path
            d="M 33 30 L 33 50 C 33 57 45 62 58 62 C 71 62 83 57 83 50 L 83 30 Z"
            fill="url(#cm-cap-band)"
          />
          <ellipse cx="58" cy="50" rx="25" ry="11" fill="#0F2C22" stroke="#D6AD62" strokeOpacity="0.45" strokeWidth="1" />
          <path
            d="M 58 6 L 108 24 L 58 42 L 8 24 Z"
            fill="url(#cm-cap-top)"
            stroke="#83A98C"
            strokeOpacity="0.55"
            strokeWidth="1"
          />
          <path d="M 58 8 L 104 24 L 58 21 L 12 24 Z" fill="#FFFFFF" fillOpacity="0.08" />
          <ellipse cx="58" cy="23.5" rx="3.2" ry="1.8" fill="#EBD6A5" />
          <path
            d="M 58 23.5 C 72 24, 84 26, 92 29 L 92 48"
            stroke="#D6AD62"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="92" cy="49" r="3" fill="#EBD6A5" />
          <path
            d="M 89 51 L 95 51 L 97.5 67 C 94 69 90 69 86.5 67 Z"
            fill="url(#cm-gold-tassel)"
          />
          <path d="M 90.5 52 L 90 66 M 92.5 52 L 93 66 M 94.2 52 L 95.5 65.5" stroke="#8C6825" strokeOpacity="0.45" strokeWidth="0.9" />
        </svg>
      </div>

      {/* Ascending 3D-Inspired Glass Steps */}
      <div className="relative z-10 flex flex-col-reverse gap-0">
        {STEPS.map((step, index) => {
          const Icon = step.Icon
          return (
            <div
              key={step.label}
              className={`relative ${step.widthClass} ${step.offsetClass} ${step.zIndex} ${index > 0 ? '-mb-2.5 sm:-mb-3' : ''}`}
            >
              <div
                className="h-3 w-full skew-x-[-36deg] rounded-t-sm border border-[#FFFFFF]/60 bg-gradient-to-r from-[#EBD6A5]/30 via-[#FFFFFF]/35 to-[#83A98C]/40 backdrop-blur-sm dark:border-[#EBD6A5]/30 dark:from-[#83A98C]/25 dark:via-[#EBD6A5]/15 dark:to-[#174B3A]/40"
                style={{ marginLeft: '5px', width: 'calc(100% - 4px)' }}
                aria-hidden="true"
              />
              <div
                className={`relative flex ${step.heightClass} items-center gap-2.5 rounded-b-lg rounded-tl-md border border-[#83A98C]/55 bg-gradient-to-br ${step.faceStyle} px-4 text-[#FFFFFF] shadow-[0_10px_22px_-8px_rgba(23,75,58,0.42)] backdrop-blur-md`}
              >
                <span
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FFFFFF]/65 to-transparent"
                  aria-hidden="true"
                />
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#FFFFFF]/20 bg-[#FFFFFF]/12 text-[#EBD6A5]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold tracking-tight text-[#FFFFFF] sm:text-[15px]">
                  {step.label}
                </span>
              </div>
              {index === 3 && (
                <span
                  className="pointer-events-none absolute -right-1.5 bottom-3 h-2.5 w-2.5 rounded-full border border-[#FFFFFF] bg-[#D6AD62] shadow-[0_0_10px_rgba(214,173,98,0.75)]"
                  aria-hidden="true"
                />
              )}
            </div>
          )
        })}
      </div>

      <div
        className="mx-auto mt-1 h-4 w-[92%] rounded-full bg-[#174B3A]/20 blur-md dark:bg-[#060D0A]/55"
        aria-hidden="true"
      />
    </div>
  )
}

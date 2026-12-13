import { cn } from '../lib/format'

/** Vector rendition of the Prabha Landmarks wordmark (navy + gold swoosh). */
export function Logo({ variant = 'dark', className }: { variant?: 'dark' | 'light'; className?: string }) {
  const ink = variant === 'dark' ? '#13235B' : '#FFFFFF'
  const gold = '#C9A24B'
  return (
    <svg viewBox="0 0 232 58" className={cn('h-10 w-auto', className)} role="img" aria-label="Prabha Landmarks">
      <defs>
        <linearGradient id={`sw-${variant}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#E3C27A" />
          <stop offset="1" stopColor="#B0862F" />
        </linearGradient>
      </defs>
      <text
        x="116"
        y="35"
        textAnchor="middle"
        fill={ink}
        fontFamily="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif"
        fontWeight={800}
        fontSize="38"
        textLength="226"
        lengthAdjust="spacingAndGlyphs"
      >
        PRABHA
      </text>
      {/* gold swoosh rising through the "AB" */}
      <path d="M86 33 C 104 18, 128 12, 152 13 C 130 16, 110 24, 95 35 Z" fill={`url(#sw-${variant})`} />
      <rect x="6" y="49.5" width="34" height="1.6" rx="0.8" fill={gold} />
      <rect x="192" y="49.5" width="34" height="1.6" rx="0.8" fill={gold} />
      <text
        x="116"
        y="54"
        textAnchor="middle"
        fill={ink}
        fontFamily="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif"
        fontWeight={600}
        fontSize="10.5"
        textLength="138"
        lengthAdjust="spacing"
      >
        LANDMARKS
      </text>
    </svg>
  )
}

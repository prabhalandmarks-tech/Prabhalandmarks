import { cn } from '../lib/format'

/** The Prabha Landmarks logo: navy + gold on light backgrounds, white + gold on dark ones. */
export function Logo({ variant = 'dark', className }: { variant?: 'dark' | 'light'; className?: string }) {
  return (
    <img
      src={variant === 'dark' ? '/images/logo-dark.png' : '/images/logo-light.png'}
      alt="Prabha Landmarks"
      width={720}
      height={149}
      decoding="async"
      draggable={false}
      className={cn('h-10 w-auto select-none', className)}
    />
  )
}

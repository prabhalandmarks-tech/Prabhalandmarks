/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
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
      className={cn('h-10 w-auto max-w-full shrink-0 object-contain object-left select-none', className)}
    />
  )
}

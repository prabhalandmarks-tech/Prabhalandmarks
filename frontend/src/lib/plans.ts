/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import type { PlanTier } from './types'

/** Metal colours for each plan tier, shared by the pricing page, the owner's account and the admin. */
export const TIER: Record<PlanTier, { label: string; medal: string; ring: string; soft: string; text: string }> = {
  BRONZE: { label: 'Bronze', medal: 'bg-gradient-to-br from-[#d39b6a] via-[#b07447] to-[#7a4b2a]', ring: 'ring-[#c9905f]/40', soft: 'bg-[#f8ede4]', text: 'text-[#8a5530]' },
  SILVER: { label: 'Silver', medal: 'bg-gradient-to-br from-[#f2f4f7] via-[#c4cad3] to-[#8e96a3]', ring: 'ring-[#aeb6c2]/50', soft: 'bg-[#eef1f5]', text: 'text-[#5b6472]' },
  GOLD: { label: 'Gold', medal: 'bg-gradient-to-br from-[#f6e3a4] via-[#d9b052] to-[#a77b22]', ring: 'ring-gold-500/50', soft: 'bg-gold-100', text: 'text-gold-700' },
  PLATINUM: { label: 'Platinum', medal: 'bg-gradient-to-br from-[#eef2f9] via-[#aab5cb] to-[#5d6b8c]', ring: 'ring-[#8f9bb6]/50', soft: 'bg-ink-50', text: 'text-ink-700' },
}

export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN')

/** "30 days", "3 months", "1 year". */
export function durationLabel(days: number) {
  if (days % 365 === 0) return days === 365 ? '1 year' : `${days / 365} years`
  if (days % 30 === 0) return days === 30 ? '1 month' : `${days / 30} months`
  return `${days} days`
}

/** Price per month, for comparing plans. */
export const perMonth = (price: number, days: number) => Math.round((price / days) * 30)

/** Loads Razorpay Checkout once (https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/). */
let loading: Promise<void> | null = null
export function loadRazorpay(): Promise<void> {
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) return Promise.resolve()
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => { loading = null; reject(new Error('Could not load the payment window. Check your internet connection and try again.')) }
    document.body.appendChild(s)
  })
  return loading
}

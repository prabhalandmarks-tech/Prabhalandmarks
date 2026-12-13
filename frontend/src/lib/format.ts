/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import type { AreaUnit, Availability, ConstructionStatus, Division, Furnishing } from './types'

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })

/** ₹1.68 Cr, ₹92 L, ₹65,000 */
export function formatPrice(value: number | null | undefined, compact = true) {
  if (value == null) return 'Price on request'
  if (!compact) return '₹' + inr.format(value)
  if (value >= 1e7) return '₹' + trim(value / 1e7) + ' Cr'
  if (value >= 1e5) return '₹' + trim(value / 1e5) + ' L'
  return '₹' + inr.format(value)
}

function trim(n: number) {
  return n.toFixed(2).replace(/\.?0+$/, '')
}

export function formatRent(value: number | null | undefined) {
  if (value == null) return 'Rent on request'
  return formatPrice(value, value >= 1e5)
}

export function priceLabel(division: Division, price: number | null) {
  return division === 'RENTALS' ? formatRent(price) : formatPrice(price)
}

export const AREA_UNIT: Record<AreaUnit, string> = {
  SQFT: 'sq.ft',
  SQYD: 'sq.yd',
  SQM: 'sq.m',
  ACRE: 'acres',
  GUNTA: 'guntas',
}

export function formatArea(area: number | null | undefined, unit: AreaUnit | null | undefined) {
  if (area == null) return null
  const u = unit ?? 'SQFT'
  const n = u === 'ACRE' ? trim(area) : inr.format(area)
  return `${n} ${AREA_UNIT[u]}`
}

export const FURNISHING: Record<Furnishing, string> = {
  UNFURNISHED: 'Unfurnished',
  SEMI_FURNISHED: 'Semi-furnished',
  FULLY_FURNISHED: 'Fully furnished',
}

export const CONSTRUCTION: Record<ConstructionStatus, string> = {
  READY_TO_MOVE: 'Ready to move',
  UNDER_CONSTRUCTION: 'Under construction',
  NEW_LAUNCH: 'New launch',
}

export const AVAILABILITY: Record<Availability, string> = {
  AVAILABLE: 'Available',
  UNDER_OFFER: 'Under offer',
  SOLD: 'Sold',
  RENTED: 'Rented',
  COMING_SOON: 'Coming soon',
}

export const DIVISION_LABEL: Record<Division, string> = { SALES: 'Prabha Sales', RENTALS: 'Prabha Rentals' }

export function titleCase(s: string) {
  return s
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

export function formatDate(iso: string | null | undefined, withTime = false) {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    timeZone: 'Asia/Kolkata',
  })
}

export function timeAgo(iso: string | null | undefined) {
  if (!iso) return ''
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d ago`
  return formatDate(iso)
}

/**
 * Requests a right-sized photo. Unsplash: the w= parameter. Uploaded JPG/PNG photos: the server's
 * -sm (480px) or -md (1000px) rendition, made on first request, falling back to the original.
 */
export function img(url: string | null | undefined, width = 900) {
  if (!url) return '/images/apartment-complex.webp'
  if (url.includes('images.unsplash.com')) return url.replace(/([?&])w=\d+/, `$1w=${width}`)
  if (url.startsWith('/uploads/') && /\.(jpe?g|png)$/i.test(url)) {
    const dpr = typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    const need = width * dpr
    if (need <= 480) return url.replace(/\.(jpe?g|png)$/i, '-sm.$1')
    if (need <= 1000) return url.replace(/\.(jpe?g|png)$/i, '-md.$1')
  }
  return url
}

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(' ')
}

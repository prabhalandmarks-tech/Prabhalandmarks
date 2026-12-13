/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { Link } from 'react-router-dom'
import { BadgeCheck, KeyRound, MapPin, ShieldCheck } from 'lucide-react'
import { useRecentDeals } from '../lib/queries'
import { formatArea, img, timeAgo } from '../lib/format'
import type { Division, RecentDeal } from '../lib/types'

const COPY = {
  SALES: {
    eyebrow: 'Our track record',
    title: 'Recently sold by Prabha Landmarks',
    sub: 'Real deals closed for real families: documents verified, registration handled.',
    stamp: 'Sold',
    count: (n: number) => `${n} ${n === 1 ? 'property' : 'properties'} sold`,
  },
  RENTALS: {
    eyebrow: 'Happy tenants',
    title: 'Recently rented out to satisfied customers',
    sub: 'Homes and offices we have handed over, with agreements and move-in sorted.',
    stamp: 'Rented',
    count: (n: number) => `${n} ${n === 1 ? 'property' : 'properties'} rented out`,
  },
} as const

/**
 * A moving strip of listings recently marked Sold / Rented, so visitors see a real track record.
 * Re-keys (and re-plays its entrance) when the division changes. Hidden while there are no deals.
 */
export function RecentDeals({ division, className = '' }: { division: Division; className?: string }) {
  const { data } = useRecentDeals(division)
  const items = data?.items ?? []
  if (!items.length) return null
  const c = COPY[division]
  const moving = items.length >= 4
  // two copies side by side make the loop seamless; ~5 s per card keeps it readable
  const loop = moving ? [...items, ...items] : items

  return (
    <section key={division} className={`deal-flash relative overflow-hidden border-y border-line bg-white ${className}`} aria-label={c.title}>
      <div className="container-x flex flex-col gap-3 pt-8 sm:flex-row sm:items-end sm:justify-between sm:pt-10">
        <div className="animate-fade-up">
          <p className="eyebrow">{c.eyebrow}</p>
          <h2 className="mt-2 text-[26px] font-medium leading-tight sm:text-[32px]">{c.title}</h2>
          <p className="mt-1.5 max-w-xl text-sm text-muted">{c.sub}</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-emerald-50 px-3.5 py-1.5 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200 sm:self-auto">
          <ShieldCheck className="h-4 w-4" /> {c.count(data!.total)}
        </span>
      </div>

      <div className={`group relative mt-6 pb-8 sm:pb-10 ${moving ? '' : 'container-x'}`}>
        {moving && (
          <>
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-white to-transparent sm:w-24" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-white to-transparent sm:w-24" />
          </>
        )}
        <div
          className={moving ? 'deal-marquee flex w-max gap-4 sm:gap-5' : 'flex gap-4 overflow-x-auto no-scrollbar sm:gap-5'}
          style={moving ? { animationDuration: `${items.length * 5}s` } : undefined}
        >
          {loop.map((d, i) => (
            <DealCard key={`${d.property.id}-${i}`} d={d} stamp={c.stamp} hidden={i >= items.length} />
          ))}
        </div>
      </div>
    </section>
  )
}

function DealCard({ d, stamp, hidden }: { d: RecentDeal; stamp: string; hidden: boolean }) {
  const p = d.property
  const sold = p.division === 'SALES'
  return (
    <Link
      to={`/property/${p.code}`}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      className="relative block w-[260px] shrink-0 overflow-hidden rounded-2xl border border-line bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:w-[300px]"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-sand">
        {p.coverImage && <img src={img(p.coverImage, 600)} alt="" loading="lazy" className="h-full w-full object-cover grayscale-[15%]" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950/70 via-ink-950/10 to-transparent" />
        <span className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] shadow-lift ${sold ? 'bg-emerald-600 text-white' : 'bg-gold-500 text-ink-950'}`}>
          {sold ? <BadgeCheck className="h-3.5 w-3.5" /> : <KeyRound className="h-3.5 w-3.5" />} {stamp}
        </span>
        <span className="absolute bottom-3 left-3 text-[11px] font-semibold text-white/90">{stamp} {timeAgo(d.closedAt)}</span>
      </div>
      <div className="p-4">
        <p className="truncate font-semibold text-ink-900">{p.title}</p>
        <p className="mt-1 flex items-center gap-1 truncate text-xs text-muted">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-gold-600" />
          {[p.propertyTypeLabel, p.locality, formatArea(p.area, p.areaUnit)].filter(Boolean).join(' · ')}
        </p>
      </div>
    </Link>
  )
}

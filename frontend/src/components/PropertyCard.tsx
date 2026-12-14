/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { Link } from 'react-router-dom'
import { BedDouble, Bath, Maximize2, MapPin, Heart, Camera, ShieldCheck, Sofa } from 'lucide-react'
import type { PropertyCard as Card } from '../lib/types'
import { AVAILABILITY, FURNISHING, cn, formatArea, img, priceLabel } from '../lib/format'
import { SmartImage } from './ui'
import { usePrefetchProperty, useSavedIds, useToggleSave } from '../lib/queries'

export function PropertyCard({ p, className }: { p: Card; className?: string }) {
  const { data: saved } = useSavedIds()
  const toggle = useToggleSave()
  const isSaved = !!saved?.includes(p.id)
  const isRental = p.division === 'RENTALS'
  const unavailable = p.availability === 'SOLD' || p.availability === 'RENTED'
  // "New" for two weeks after the listing first went on the website
  const isNew = !!p.publishedAt && Date.now() - new Date(p.publishedAt).getTime() < 14 * 864e5
  const prefetch = usePrefetchProperty()
  const warm = () => prefetch(p.code)

  return (
    <article
      onMouseEnter={warm}
      onFocus={warm}
      onTouchStart={warm}
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift',
        className,
      )}
    >
      <Link to={`/property/${p.code}`} className="relative block aspect-[4/3] overflow-hidden" aria-label={p.title}>
        <SmartImage
          src={img(p.coverImage, 720)}
          alt={p.title}
          className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
        />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink-950/60 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className={cn('badge', isRental ? 'bg-gold-500 text-ink-950' : 'bg-ink-900 text-white')}>
            {isRental ? 'For Rent' : 'For Sale'}
          </span>
          {isNew && !unavailable && <span className="badge animate-pulse bg-emerald-600 text-white [animation-iteration-count:3]">New</span>}
          {p.featured && <span className="badge bg-white/95 text-gold-700">Featured</span>}
          {unavailable && <span className="badge bg-red-600 text-white">{AVAILABILITY[p.availability]}</span>}
        </div>
        <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-md bg-ink-950/55 px-2 py-1 text-[11px] font-medium text-white backdrop-blur">
          <Camera className="h-3.5 w-3.5" /> {p.imageCount}
        </div>
        {p.approvalAuthority && (
          <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-md bg-white/95 px-2 py-1 text-[11px] font-bold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" /> {p.approvalAuthority}
          </div>
        )}
      </Link>
      <button
        onClick={() => toggle(p.id, !isSaved)}
        className={cn(
          'absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/95 shadow transition hover:scale-105',
          isSaved ? 'text-red-500' : 'text-ink-800',
        )}
        aria-label={isSaved ? 'Remove from saved' : 'Save property'}
        aria-pressed={isSaved}
      >
        <Heart className={cn('h-[18px] w-[18px]', isSaved && 'fill-current')} />
      </button>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-display text-[22px] font-semibold leading-none text-ink-900">
            {priceLabel(p.division, p.price)}
            {isRental && <span className="ml-1 font-sans text-xs font-medium text-muted">/month</span>}
          </p>
          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-gold-600">{p.propertyTypeLabel}</span>
        </div>
        <Link to={`/property/${p.code}`} className="mt-2.5 line-clamp-1 font-semibold text-ink-900 hover:text-ink-700">
          {p.title}
        </Link>
        <p className="mt-1 flex items-center gap-1 text-[13px] text-muted">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="line-clamp-1">{[p.locality, p.city].filter(Boolean).join(', ')}</span>
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line pt-3.5 text-[13px] text-ink-800">
          {p.bedrooms != null && (
            <span className="flex items-center gap-1.5">
              <BedDouble className="h-4 w-4 text-gold-600" /> {p.bedrooms} BHK
            </span>
          )}
          {p.bathrooms != null && p.bedrooms != null && (
            <span className="flex items-center gap-1.5">
              <Bath className="h-4 w-4 text-gold-600" /> {p.bathrooms} Bath
            </span>
          )}
          {p.area != null && (
            <span className="flex items-center gap-1.5">
              <Maximize2 className="h-4 w-4 text-gold-600" /> {formatArea(p.area, p.areaUnit)}
            </span>
          )}
          {isRental && p.furnishing && p.bedrooms == null && (
            <span className="flex items-center gap-1.5">
              <Sofa className="h-4 w-4 text-gold-600" /> {FURNISHING[p.furnishing]}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

export function PropertyCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      <div className="skeleton aspect-[4/3] rounded-none" />
      <div className="space-y-3 p-5">
        <div className="skeleton h-6 w-1/2" />
        <div className="skeleton h-4 w-4/5" />
        <div className="skeleton h-3 w-2/5" />
        <div className="skeleton h-4 w-full" />
      </div>
    </div>
  )
}

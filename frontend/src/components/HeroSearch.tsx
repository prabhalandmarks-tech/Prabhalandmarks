/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapPin, Search, Building2, Wallet, Home, KeyRound } from 'lucide-react'
import { useMeta } from '../lib/queries'
import { api } from '../lib/api'
import type { Division } from '../lib/types'
import { cn } from '../lib/format'

export const BUDGETS: Record<Division, { label: string; min?: number; max?: number }[]> = {
  SALES: [
    { label: 'Under ₹50 L', max: 5_000_000 },
    { label: '₹50 L – ₹1 Cr', min: 5_000_000, max: 10_000_000 },
    { label: '₹1 Cr – ₹2 Cr', min: 10_000_000, max: 20_000_000 },
    { label: '₹2 Cr – ₹5 Cr', min: 20_000_000, max: 50_000_000 },
    { label: 'Above ₹5 Cr', min: 50_000_000 },
  ],
  RENTALS: [
    { label: 'Under ₹25,000', max: 25_000 },
    { label: '₹25,000 – ₹50,000', min: 25_000, max: 50_000 },
    { label: '₹50,000 – ₹1 L', min: 50_000, max: 100_000 },
    { label: '₹1 L – ₹3 L', min: 100_000, max: 300_000 },
    { label: 'Above ₹3 L', min: 300_000 },
  ],
}

export function useLocationSuggest(q: string) {
  const [items, setItems] = useState<string[]>([])
  useEffect(() => {
    const term = q.trim()
    if (term.length < 1) {
      setItems([])
      return
    }
    const ctl = new AbortController()
    const t = setTimeout(() => {
      api<string[]>('/api/public/locations/suggest', { query: { q: term }, signal: ctl.signal })
        .then(setItems)
        .catch(() => {})
    }, 180)
    return () => {
      clearTimeout(t)
      ctl.abort()
    }
  }, [q])
  return items
}

export function HeroSearch({ division: controlled, onDivisionChange }: { division?: Division; onDivisionChange?: (d: Division) => void } = {}) {
  const nav = useNavigate()
  const { data: meta } = useMeta()
  const [own, setOwn] = useState<Division>('SALES')
  const division = controlled ?? own
  const setDivision = (d: Division) => {
    setOwn(d)
    onDivisionChange?.(d)
  }
  const [location, setLocation] = useState('')
  const [type, setType] = useState('')
  const [budget, setBudget] = useState('')
  const [focus, setFocus] = useState(false)
  const [active, setActive] = useState(-1)
  const suggestions = useLocationSuggest(location)
  const boxRef = useRef<HTMLDivElement>(null)

  const types = useMemo(() => (meta?.types ?? []).filter((t) => t.division === division), [meta, division])

  function submit(loc = location) {
    const sp = new URLSearchParams()
    if (loc.trim()) sp.set('location', loc.trim())
    if (type) {
      const [category, code] = type.split(':')
      sp.set('category', category)
      sp.set('types', code)
    }
    if (budget) {
      const b = BUDGETS[division][Number(budget)]
      if (b.min) sp.set('minPrice', String(b.min))
      if (b.max) sp.set('maxPrice', String(b.max))
    }
    nav(`/${division === 'SALES' ? 'sales' : 'rentals'}${sp.toString() ? '?' + sp : ''}`)
  }

  // one compact field: small label above the value, separated by thin dividers on desktop
  const fieldCls = 'flex min-w-0 items-center gap-2.5 px-4 py-2.5 transition hover:bg-sand/60 focus-within:bg-sand/60 md:py-0'
  const labelCls = 'block text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted'
  const valueCls = 'w-full truncate bg-transparent text-sm font-medium text-ink-900 outline-none'

  return (
    <div className="w-full max-w-[860px] rounded-2xl bg-white shadow-lift ring-1 ring-black/5">
      <div className="flex items-center justify-between gap-4 border-b border-line p-3 sm:px-4">
        {/* Buy / Rent: a segmented switch with a sliding navy pill */}
        <div className="relative grid w-full grid-cols-2 rounded-xl bg-sand p-1 sm:w-[300px]" role="tablist" aria-label="Search type">
          <span
            aria-hidden
            className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-ink-900 shadow-card transition-transform duration-300 ease-[cubic-bezier(.2,.7,.2,1)]"
            style={{ transform: division === 'RENTALS' ? 'translateX(100%)' : 'none' }}
          />
          {(['SALES', 'RENTALS'] as Division[]).map((d) => {
            const on = division === d
            const Icon = d === 'SALES' ? Home : KeyRound
            return (
              <button
                key={d}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => {
                  setDivision(d)
                  setType('')
                  setBudget('')
                }}
                className={cn(
                  'relative z-10 flex items-center justify-center gap-2 rounded-lg py-2.5 text-[16px] font-bold tracking-wide transition-colors duration-300',
                  on ? 'text-white' : 'text-ink-800/70 hover:text-ink-900',
                )}
              >
                <Icon className={cn('h-[18px] w-[18px] transition-colors duration-300', on ? 'text-gold-400' : 'text-ink-800/50')} strokeWidth={2.2} />
                {d === 'SALES' ? 'Buy' : 'Rent'}
              </button>
            )
          })}
        </div>
        <span className="hidden text-right text-xs font-medium text-muted md:block">
          {division === 'SALES' ? 'Homes, plots & commercial for sale' : 'Homes & offices for rent'}
        </span>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        className="flex flex-col divide-y divide-line p-1.5 md:h-[60px] md:flex-row md:items-stretch md:divide-x md:divide-y-0"
      >
        <div ref={boxRef} className="relative md:flex-[1.5]">
          <label className={cn(fieldCls, 'h-full rounded-xl')}>
            <MapPin className="h-[18px] w-[18px] shrink-0 text-gold-600" />
            <span className="min-w-0 flex-1">
              <span className={labelCls}>Location</span>
              <input
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value)
                  setActive(-1)
                }}
                onFocus={() => setFocus(true)}
                onBlur={() => setTimeout(() => setFocus(false), 150)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') setActive((a) => Math.min(a + 1, suggestions.length - 1))
                  if (e.key === 'ArrowUp') setActive((a) => Math.max(a - 1, -1))
                  if (e.key === 'Enter' && active >= 0) {
                    e.preventDefault()
                    setLocation(suggestions[active])
                    submit(suggestions[active])
                  }
                }}
                placeholder="Locality, area or PIN code"
                className={cn(valueCls, 'placeholder:font-normal placeholder:text-ink-600/50')}
                autoComplete="off"
                role="combobox"
                aria-expanded={focus && suggestions.length > 0}
              />
            </span>
          </label>
          {focus && suggestions.length > 0 && (
            <ul className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-lift" role="listbox">
              {suggestions.map((s, i) => (
                <li key={s}>
                  <button
                    type="button"
                    onMouseDown={() => {
                      setLocation(s)
                      submit(s)
                    }}
                    className={cn('flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm hover:bg-sand', i === active && 'bg-sand')}
                  >
                    <MapPin className="h-4 w-4 text-muted" /> {s}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <label className={cn(fieldCls, 'md:flex-1')}>
          <Building2 className="h-[18px] w-[18px] shrink-0 text-gold-600" />
          <span className="min-w-0 flex-1">
            <span className={labelCls}>Property type</span>
            <select value={type} onChange={(e) => setType(e.target.value)} className={cn(valueCls, 'cursor-pointer')}>
              <option value="">All types</option>
              {(['RESIDENTIAL', 'COMMERCIAL'] as const).map((c) => (
                <optgroup key={c} label={c === 'RESIDENTIAL' ? 'Residential' : 'Commercial'}>
                  {types
                    .filter((t) => t.category === c)
                    .map((t) => (
                      <option key={t.id} value={`${c}:${t.code}`}>
                        {t.label}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </span>
        </label>
        <label className={cn(fieldCls, 'md:flex-1')}>
          <Wallet className="h-[18px] w-[18px] shrink-0 text-gold-600" />
          <span className="min-w-0 flex-1">
            <span className={labelCls}>{division === 'SALES' ? 'Budget' : 'Monthly rent'}</span>
            <select value={budget} onChange={(e) => setBudget(e.target.value)} className={cn(valueCls, 'cursor-pointer')}>
              <option value="">Any budget</option>
              {BUDGETS[division].map((b, i) => (
                <option key={b.label} value={i}>
                  {b.label}
                </option>
              ))}
            </select>
          </span>
        </label>
        <div className="!border-0 pt-1.5 md:pl-1.5 md:pt-0">
          <button type="submit" className="btn-primary h-12 w-full rounded-xl px-6 text-sm md:h-full md:w-auto">
            <Search className="h-4 w-4" /> Search
          </button>
        </div>
      </form>
    </div>
  )
}

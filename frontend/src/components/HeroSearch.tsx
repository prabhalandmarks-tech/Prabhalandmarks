import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapPin, Search, Building2, Wallet } from 'lucide-react'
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

export function HeroSearch() {
  const nav = useNavigate()
  const { data: meta } = useMeta()
  const [division, setDivision] = useState<Division>('SALES')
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

  const tabCls = (on: boolean) =>
    cn(
      'relative px-1 pb-2.5 pt-3 text-sm font-semibold transition',
      on ? 'text-ink-900 after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full after:bg-gold-500' : 'text-muted hover:text-ink-900',
    )
  // one compact field: small label above the value, separated by thin dividers on desktop
  const fieldCls = 'flex min-w-0 items-center gap-2.5 px-4 py-2.5 transition hover:bg-sand/60 focus-within:bg-sand/60 md:py-0'
  const labelCls = 'block text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted'
  const valueCls = 'w-full truncate bg-transparent text-sm font-medium text-ink-900 outline-none'

  return (
    <div className="w-full max-w-[860px] rounded-2xl bg-white shadow-lift ring-1 ring-black/5">
      <div className="flex items-center justify-between border-b border-line px-5">
        <div className="flex gap-6" role="tablist" aria-label="Search type">
          {(['SALES', 'RENTALS'] as Division[]).map((d) => (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={division === d}
              onClick={() => {
                setDivision(d)
                setType('')
                setBudget('')
              }}
              className={tabCls(division === d)}
            >
              {d === 'SALES' ? 'Buy' : 'Rent'}
            </button>
          ))}
        </div>
        <span className="hidden text-xs text-muted sm:block">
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

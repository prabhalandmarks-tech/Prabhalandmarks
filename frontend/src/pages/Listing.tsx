/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronRight, MapPin, Search, SlidersHorizontal, X } from 'lucide-react'
import type { Category, CustomField, Division, PropertyType } from '../lib/types'
import { useMeta, usePrefetchListing, useProperties } from '../lib/queries'
import { PropertyCard, PropertyCardSkeleton } from '../components/PropertyCard'
import { Drawer, EmptyState, ErrorState, Pagination } from '../components/ui'
import { BUDGETS, useLocationSuggest } from '../components/HeroSearch'
import { CONSTRUCTION, FURNISHING, cn, formatPrice } from '../lib/format'
import { errorMessage } from '../lib/api'
import { usePageMeta } from '../lib/seo'

const SORTS: Record<Division, { v: string; l: string }[]> = {
  SALES: [
    { v: 'latest', l: 'Latest' },
    { v: 'featured', l: 'Featured first' },
    { v: 'price_asc', l: 'Price: Low to High' },
    { v: 'price_desc', l: 'Price: High to Low' },
    { v: 'popular', l: 'Most viewed' },
  ],
  RENTALS: [
    { v: 'latest', l: 'Recently added' },
    { v: 'price_asc', l: 'Lowest rent' },
    { v: 'price_desc', l: 'Highest rent' },
    { v: 'featured', l: 'Featured first' },
  ],
}

const HERO: Record<Division, { title: string; sub: string; image: string }> = {
  SALES: {
    title: 'Properties for sale',
    sub: 'Apartments, villas, approved plots, lands and commercial spaces across Hyderabad.',
    image: '/images/apartment-night.webp',
  },
  RENTALS: {
    title: 'Properties for rent',
    sub: 'Flats, houses, villas, offices and shops. Verified listings, transparent deposits.',
    image: '/images/apartment-complex.webp',
  },
}

const FILTER_KEYS = ['types', 'location', 'minPrice', 'maxPrice', 'minArea', 'maxArea', 'bedrooms', 'bathrooms', 'furnishing', 'availability', 'constructionStatus', 'approval', 'q', 'cf']

export default function Listing({ division }: { division: Division }) {
  const [sp, setSp] = useSearchParams()
  const { data: meta } = useMeta()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [q, setQ] = useState(sp.get('q') ?? '')

  const category = (sp.get('category') as Category | null) ?? undefined
  const types = sp.getAll('types').flatMap((t) => t.split(',')).filter(Boolean)
  const page = Number(sp.get('page') ?? 0)
  const sort = sp.get('sort') ?? 'latest'

  usePageMeta(
    HERO[division].title,
    division === 'SALES'
      ? 'Verified apartments, villas, open plots, lands and commercial properties for sale in Hyderabad. HMDA, DTCP and RERA approved.'
      : 'Flats, independent houses, villas, office spaces and shops for rent in Hyderabad, with clear rent and deposit details.',
  )

  const query = useMemo(() => {
    const o: Record<string, string | string[] | number | undefined> = { division, sort, page, size: 12 }
    for (const k of ['category', ...FILTER_KEYS]) {
      if (k === 'types' || k === 'cf') continue
      const v = sp.get(k)
      if (v) o[k] = v
    }
    if (types.length) o.types = types
    const cf = sp.getAll('cf')
    if (cf.length) o.cf = cf
    return o
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp, division])

  const { data, isLoading, isFetching, error, refetch } = useProperties(query)

  // fetch the next page in the background so "Next" opens instantly
  const prefetchListing = usePrefetchListing()
  const hasNext = !!data && data.page + 1 < data.totalPages
  useEffect(() => {
    if (hasNext) prefetchListing({ ...query, page: page + 1 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasNext, query, page])

  function update(changes: Record<string, string | string[] | null | undefined>, resetPage = true) {
    const next = new URLSearchParams(sp)
    for (const [k, v] of Object.entries(changes)) {
      next.delete(k)
      if (Array.isArray(v)) v.forEach((x) => next.append(k, x))
      else if (v != null && v !== '') next.set(k, v)
    }
    if (resetPage) next.delete('page')
    setSp(next, { replace: false })
  }

  const allTypes = (meta?.types ?? []).filter((t) => t.division === division)
  const visibleTypes = allTypes.filter((t) => !category || t.category === category)
  const activeCount = FILTER_KEYS.filter((k) => k !== 'cf' && sp.get(k)).length + sp.getAll('cf').length
  const fieldFilters = filterableFields(visibleTypes, types)

  const filters = (
    <Filters division={division} category={category} sp={sp} update={update} approvals={meta?.approvals ?? []} fieldFilters={fieldFilters} />
  )

  return (
    <>
      {/* banner */}
      <section className="relative isolate overflow-hidden bg-ink-950 pb-10 pt-28 text-white sm:pb-14 sm:pt-36">
        <img src={HERO[division].image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-35" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink-950 via-ink-950/80 to-ink-950/40" />
        <div className="container-x">
          <nav className="flex items-center gap-1.5 text-xs text-white/60" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-white">Home</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-white">{division === 'SALES' ? 'Prabha Sales' : 'Prabha Rentals'}</span>
          </nav>
          <p className="eyebrow mt-5">{division === 'SALES' ? '01 — Prabha Sales' : '02 — Prabha Rentals'}</p>
          <h1 className="mt-3 text-4xl font-medium sm:text-5xl">{HERO[division].title}</h1>
          <p className="mt-3 max-w-xl text-white/70">{HERO[division].sub}</p>

          {/* category tabs */}
          <div className="mt-8 flex gap-2">
            {[
              { v: undefined, l: 'All' },
              { v: 'RESIDENTIAL', l: 'Residential' },
              { v: 'COMMERCIAL', l: 'Commercial' },
            ].map((c) => (
              <button
                key={c.l}
                onClick={() => update({ category: c.v ?? null, types: null })}
                className={cn(
                  'rounded-full px-5 py-2 text-sm font-semibold transition',
                  category === c.v ? 'bg-gold-500 text-ink-950' : 'bg-white/10 text-white hover:bg-white/20',
                )}
              >
                {c.l}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* sticky toolbar */}
      <div className="sticky top-[72px] z-30 border-b border-line bg-ivory/95 backdrop-blur">
        <div className="container-x py-3">
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 no-scrollbar">
            <button
              onClick={() => update({ types: null })}
              className={cn('chip shrink-0', types.length === 0 && 'chip-active')}
            >
              All {category ? (category === 'RESIDENTIAL' ? 'residential' : 'commercial') : 'types'}
            </button>
            {visibleTypes.map((t) => {
              const on = types.includes(t.code)
              return (
                <button
                  key={t.id}
                  onClick={() =>
                    update({
                      types: on ? types.filter((x) => x !== t.code) : [...types, t.code],
                      category: category ?? t.category,
                    })
                  }
                  className={cn('chip shrink-0', on && 'chip-active')}
                >
                  {t.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="container-x grid gap-8 py-8 lg:grid-cols-[280px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-[150px] max-h-[calc(100vh-170px)] overflow-y-auto rounded-2xl border border-line bg-white p-5 no-scrollbar">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-sans text-base font-bold">Filters</h2>
              {activeCount > 0 && (
                <button className="text-xs font-semibold text-gold-700 hover:underline" onClick={() => update(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])))}>
                  Clear all
                </button>
              )}
            </div>
            {filters}
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <form
              className="relative flex-1"
              onSubmit={(e) => {
                e.preventDefault()
                update({ q: q.trim() || null })
              }}
            >
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by project, locality or property ID"
                className="input pl-10"
                aria-label="Search properties"
              />
            </form>
            <div className="flex gap-2">
              <button className="btn-outline flex-1 lg:hidden" onClick={() => setFiltersOpen(true)}>
                <SlidersHorizontal className="h-4 w-4" /> Filters
                {activeCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-ink-900 px-1 text-[11px] text-white">{activeCount}</span>}
              </button>
              <select
                value={sort}
                onChange={(e) => update({ sort: e.target.value })}
                className="input w-auto flex-1 cursor-pointer font-semibold sm:flex-none"
                aria-label="Sort by"
              >
                {SORTS[division].map((s) => (
                  <option key={s.v} value={s.v}>
                    {s.l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <ActiveFilters
            sp={sp}
            update={update}
            division={division}
            typeLabels={Object.fromEntries(allTypes.map((t) => [t.code, t.label]))}
            fieldLabels={Object.fromEntries(allTypes.flatMap((t) => t.fields).map((f) => [f.key, f]))}
          />

          <p className="mt-5 text-sm text-muted" aria-live="polite">
            {data ? (
              <>
                <b className="text-ink-900">{data.totalElements}</b> {data.totalElements === 1 ? 'property' : 'properties'} found
                {isFetching && !isLoading && ' · updating…'}
              </>
            ) : (
              ' '
            )}
          </p>

          <div className="mt-4">
            {error ? (
              <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
            ) : isLoading ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <PropertyCardSkeleton key={i} />
                ))}
              </div>
            ) : data && data.content.length === 0 ? (
              <EmptyState
                title="No properties match these filters"
                body="Try widening your budget or location, or clear some filters. New listings are added every week."
                action={
                  <button className="btn-primary" onClick={() => setSp(new URLSearchParams())}>
                    Clear all filters
                  </button>
                }
              />
            ) : (
              <div className={cn('grid gap-5 sm:grid-cols-2 xl:grid-cols-3', isFetching && 'opacity-70 transition-opacity')}>
                {data?.content.map((p) => <PropertyCard key={p.id} p={p} />)}
              </div>
            )}
          </div>

          {data && (
            <div className="mt-10">
              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                onChange={(p) => {
                  update({ page: String(p) }, false)
                  window.scrollTo({ top: 260, behavior: 'smooth' })
                }}
              />
            </div>
          )}
        </div>
      </div>

      <Drawer
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filters"
        footer={
          <div className="flex gap-3">
            <button className="btn-outline flex-1" onClick={() => update(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])))}>
              Clear
            </button>
            <button className="btn-primary flex-[2]" onClick={() => setFiltersOpen(false)}>
              Show {data?.totalElements ?? ''} results
            </button>
          </div>
        }
      >
        <div className="p-5">{filters}</div>
      </Drawer>
    </>
  )
}

/* ------------------------------------------------------------------------- */

type Update = (c: Record<string, string | string[] | null | undefined>, resetPage?: boolean) => void

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line py-5 first:border-t-0">
      <h3 className="mb-3 font-sans text-[13px] font-bold uppercase tracking-wider text-ink-700">{title}</h3>
      {children}
    </div>
  )
}

function Filters({
  division,
  category,
  sp,
  update,
  approvals,
  fieldFilters,
}: {
  division: Division
  category?: Category
  sp: URLSearchParams
  update: Update
  approvals: string[]
  fieldFilters: CustomField[]
}) {
  const [loc, setLoc] = useState(sp.get('location') ?? '')
  const [focus, setFocus] = useState(false)
  const suggestions = useLocationSuggest(loc)
  const [minArea, setMinArea] = useState(sp.get('minArea') ?? '')
  const [maxArea, setMaxArea] = useState(sp.get('maxArea') ?? '')
  // keep the text box in step when the URL's location changes (back button, chips)
  const urlLoc = sp.get('location') ?? ''
  const [lastUrlLoc, setLastUrlLoc] = useState(urlLoc)
  if (urlLoc !== lastUrlLoc) {
    setLastUrlLoc(urlLoc)
    setLoc(urlLoc)
  }

  const minPrice = sp.get('minPrice') ?? ''
  const maxPrice = sp.get('maxPrice') ?? ''
  const budgetIdx = BUDGETS[division].findIndex(
    (b) => String(b.min ?? '') === minPrice && String(b.max ?? '') === maxPrice,
  )
  const showRooms = category !== 'COMMERCIAL'

  return (
    <div>
      <Group title="Location">
        <div className="relative">
          <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={loc}
            onChange={(e) => setLoc(e.target.value)}
            onFocus={() => setFocus(true)}
            onBlur={() => {
              setTimeout(() => setFocus(false), 150)
              if ((sp.get('location') ?? '') !== loc.trim()) update({ location: loc.trim() || null })
            }}
            onKeyDown={(e) => e.key === 'Enter' && update({ location: loc.trim() || null })}
            placeholder="Locality or city"
            className="input pl-9"
          />
          {focus && suggestions.length > 0 && (
            <ul className="absolute inset-x-0 top-full z-10 mt-1 rounded-lg border border-line bg-white py-1 shadow-lift">
              {suggestions.map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    onMouseDown={() => {
                      setLoc(s)
                      update({ location: s })
                    }}
                    className="w-full px-3 py-2 text-left text-sm hover:bg-sand"
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Group>

      <Group title={division === 'SALES' ? 'Budget' : 'Monthly rent'}>
        <div className="flex flex-col gap-1.5">
          {BUDGETS[division].map((b, i) => (
            <label key={b.label} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-sand">
              <input
                type="radio"
                name={`budget-${division}`}
                checked={budgetIdx === i}
                onChange={() => update({ minPrice: b.min ? String(b.min) : null, maxPrice: b.max ? String(b.max) : null })}
                className="h-4 w-4 accent-ink-900"
              />
              {b.label}
            </label>
          ))}
          {(minPrice || maxPrice) && budgetIdx < 0 && (
            <p className="px-2 text-xs text-muted">
              Custom: {minPrice ? formatPrice(Number(minPrice)) : 'Any'} – {maxPrice ? formatPrice(Number(maxPrice)) : 'Any'}
            </p>
          )}
          {(minPrice || maxPrice) && (
            <button className="self-start px-2 text-xs font-semibold text-gold-700" onClick={() => update({ minPrice: null, maxPrice: null })}>
              Any budget
            </button>
          )}
        </div>
      </Group>

      {showRooms && (
        <Group title="Bedrooms">
          <div className="flex flex-wrap gap-2">
            {['1', '2', '3', '4'].map((b) => (
              <button
                key={b}
                onClick={() => update({ bedrooms: sp.get('bedrooms') === b ? null : b })}
                className={cn('chip', sp.get('bedrooms') === b && 'chip-active')}
              >
                {b === '4' ? '4+ BHK' : `${b} BHK`}
              </button>
            ))}
          </div>
        </Group>
      )}

      <Group title="Bathrooms">
        <div className="flex flex-wrap gap-2">
          {['1', '2', '3'].map((b) => (
            <button
              key={b}
              onClick={() => update({ bathrooms: sp.get('bathrooms') === b ? null : b })}
              className={cn('chip', sp.get('bathrooms') === b && 'chip-active')}
            >
              {b}+
            </button>
          ))}
        </div>
      </Group>

      <Group title="Area (sq.ft / sq.yd)">
        <div className="flex items-center gap-2">
          <input
            className="input"
            inputMode="numeric"
            placeholder="Min"
            value={minArea}
            onChange={(e) => setMinArea(e.target.value.replace(/\D/g, ''))}
            onBlur={() => update({ minArea: minArea || null })}
          />
          <span className="text-muted">–</span>
          <input
            className="input"
            inputMode="numeric"
            placeholder="Max"
            value={maxArea}
            onChange={(e) => setMaxArea(e.target.value.replace(/\D/g, ''))}
            onBlur={() => update({ maxArea: maxArea || null })}
          />
        </div>
      </Group>

      {division === 'RENTALS' ? (
        <Group title="Furnishing">
          <div className="flex flex-wrap gap-2">
            {Object.entries(FURNISHING).map(([k, l]) => (
              <button
                key={k}
                onClick={() => update({ furnishing: sp.get('furnishing') === k ? null : k })}
                className={cn('chip', sp.get('furnishing') === k && 'chip-active')}
              >
                {l}
              </button>
            ))}
          </div>
        </Group>
      ) : (
        <>
          <Group title="Construction status">
            <div className="flex flex-wrap gap-2">
              {Object.entries(CONSTRUCTION).map(([k, l]) => (
                <button
                  key={k}
                  onClick={() => update({ constructionStatus: sp.get('constructionStatus') === k ? null : k })}
                  className={cn('chip', sp.get('constructionStatus') === k && 'chip-active')}
                >
                  {l}
                </button>
              ))}
            </div>
          </Group>
          <Group title="Approvals">
            <div className="flex flex-wrap gap-2">
              {approvals.filter((a) => a !== 'Other').map((a) => (
                <button
                  key={a}
                  onClick={() => update({ approval: sp.get('approval') === a ? null : a })}
                  className={cn('chip', sp.get('approval') === a && 'chip-active')}
                >
                  {a}
                </button>
              ))}
            </div>
          </Group>
        </>
      )}

      {fieldFilters.length > 0 && (
        <Group title="More filters">
          <FieldFilters fields={fieldFilters} sp={sp} update={update} />
        </Group>
      )}

      <Group title="Availability">
        <select
          className="input cursor-pointer"
          value={sp.get('availability') ?? ''}
          onChange={(e) => update({ availability: e.target.value || null })}
        >
          <option value="">Any</option>
          <option value="AVAILABLE">Available now</option>
          <option value="COMING_SOON">Coming soon</option>
          <option value="UNDER_OFFER">Under offer</option>
        </select>
      </Group>
    </div>
  )
}

function ActiveFilters({
  sp,
  update,
  division,
  typeLabels,
  fieldLabels,
}: {
  sp: URLSearchParams
  update: Update
  division: Division
  typeLabels: Record<string, string>
  fieldLabels: Record<string, CustomField>
}) {
  const chips: { k: string; label: string; clear: Record<string, null | string[]> }[] = []
  const types = sp.getAll('types')
  types.forEach((t) =>
    chips.push({ k: 't' + t, label: typeLabels[t] ?? t, clear: { types: types.filter((x) => x !== t) } }),
  )
  if (sp.get('location')) chips.push({ k: 'loc', label: sp.get('location')!, clear: { location: null } })
  if (sp.get('q')) chips.push({ k: 'q', label: `“${sp.get('q')}”`, clear: { q: null } })
  if (sp.get('minPrice') || sp.get('maxPrice')) {
    const a = sp.get('minPrice') ? formatPrice(Number(sp.get('minPrice'))) : 'Any'
    const b = sp.get('maxPrice') ? formatPrice(Number(sp.get('maxPrice'))) : 'Any'
    chips.push({ k: 'price', label: `${a} – ${b}${division === 'RENTALS' ? '/mo' : ''}`, clear: { minPrice: null, maxPrice: null } })
  }
  if (sp.get('bedrooms')) chips.push({ k: 'bed', label: `${sp.get('bedrooms')}${sp.get('bedrooms') === '4' ? '+' : ''} BHK`, clear: { bedrooms: null } })
  if (sp.get('bathrooms')) chips.push({ k: 'bath', label: `${sp.get('bathrooms')}+ baths`, clear: { bathrooms: null } })
  if (sp.get('minArea') || sp.get('maxArea'))
    chips.push({ k: 'area', label: `Area ${sp.get('minArea') ?? 0} – ${sp.get('maxArea') ?? 'any'}`, clear: { minArea: null, maxArea: null } })
  if (sp.get('furnishing')) chips.push({ k: 'f', label: FURNISHING[sp.get('furnishing') as keyof typeof FURNISHING], clear: { furnishing: null } })
  if (sp.get('constructionStatus'))
    chips.push({ k: 'c', label: CONSTRUCTION[sp.get('constructionStatus') as keyof typeof CONSTRUCTION], clear: { constructionStatus: null } })
  if (sp.get('approval')) chips.push({ k: 'a', label: `${sp.get('approval')} approved`, clear: { approval: null } })
  if (sp.get('availability')) chips.push({ k: 'av', label: sp.get('availability')!.replace('_', ' ').toLowerCase(), clear: { availability: null } })
  const cf = sp.getAll('cf')
  for (const entry of cf) {
    const [key, value] = splitFieldFilter(entry)
    const f = fieldLabels[key]
    if (!f) continue
    chips.push({
      k: 'cf' + entry,
      label: f.type === 'YES_NO' ? (value === 'true' ? f.label : `${f.label}: No`) : `${f.label}: ${value}`,
      clear: { cf: cf.filter((x) => x !== entry) },
    })
  }
  if (!chips.length) return null
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {chips.map((c) => (
        <button
          key={c.k}
          onClick={() => update(c.clear)}
          className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 py-1.5 pl-3 pr-2 text-xs font-semibold capitalize text-white hover:bg-ink-800"
        >
          {c.label} <X className="h-3.5 w-3.5" />
        </button>
      ))}
    </div>
  )
}

/** "key:value" → [key, value]; values may themselves contain ":" */
function splitFieldFilter(entry: string): [string, string] {
  const i = entry.indexOf(':')
  return i < 0 ? [entry, ''] : [entry.slice(0, i), entry.slice(i + 1)]
}

/**
 * Extra fields offered as filters for the types in view (all types of the division/category,
 * or just the ones the visitor picked). Types that share a field key are merged.
 */
function filterableFields(visibleTypes: PropertyType[], picked: string[]): CustomField[] {
  const inView = picked.length ? visibleTypes.filter((t) => picked.includes(t.code)) : visibleTypes
  const byKey = new Map<string, CustomField>()
  for (const t of inView) {
    for (const f of t.fields ?? []) {
      if (!f.filterable) continue
      const seen = byKey.get(f.key)
      if (!seen) byKey.set(f.key, { ...f, options: [...f.options] })
      else if (seen.type === 'SELECT' && f.type === 'SELECT')
        for (const o of f.options) if (!seen.options.includes(o)) seen.options.push(o)
    }
  }
  return [...byKey.values()]
}

/** Yes/No fields become on/off chips; list fields become dropdowns. */
function FieldFilters({ fields, sp, update }: { fields: CustomField[]; sp: URLSearchParams; update: Update }) {
  const cf = sp.getAll('cf')
  const current = (key: string) => {
    const hit = cf.find((x) => splitFieldFilter(x)[0] === key)
    return hit ? splitFieldFilter(hit)[1] : ''
  }
  const set = (key: string, value: string) =>
    update({ cf: [...cf.filter((x) => splitFieldFilter(x)[0] !== key), ...(value ? [`${key}:${value}`] : [])] })

  const yesNo = fields.filter((f) => f.type === 'YES_NO')
  const lists = fields.filter((f) => f.type === 'SELECT')
  return (
    <div className="space-y-4">
      {yesNo.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {yesNo.map((f) => {
            const on = current(f.key) === 'true'
            return (
              <button key={f.key} type="button" aria-pressed={on} onClick={() => set(f.key, on ? '' : 'true')} className={cn('chip', on && 'chip-active')}>
                {f.label}
              </button>
            )
          })}
        </div>
      )}
      {lists.map((f) => (
        <label key={f.key} className="block">
          <span className="mb-1.5 block text-xs font-semibold text-muted">{f.label}</span>
          <select className="input cursor-pointer" value={current(f.key)} onChange={(e) => set(f.key, e.target.value)}>
            <option value="">Any</option>
            {f.options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
      ))}
    </div>
  )
}

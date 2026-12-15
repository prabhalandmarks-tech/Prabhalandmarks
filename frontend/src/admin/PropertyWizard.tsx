/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Home,
  ImagePlus,
  KeyRound,
  Loader2,
  Sparkles,
  Star,
  Wand2,
  Store,
  Trash2,
  UploadCloud,
  XCircle,
  GripVertical,
  Plus,
  X,
} from 'lucide-react'
import { api, ApiError, errorMessage, uploadFiles } from '../lib/api'
import { PhotoEditor } from '../components/PhotoEditor'
import { PlanPicker } from '../components/PlanPicker'
import { autoEnhance, loadBitmap, NO_EDIT, render as renderPhoto, toJpeg } from '../lib/photoEdit'
import type { Category, CustomField, Division, MySubscription, PropertyDetail, PropertyType } from '../lib/types'
import { useMeta } from '../lib/queries'
import { AREA_UNIT, CONSTRUCTION, FURNISHING, AVAILABILITY, cn, formatArea, img, priceLabel } from '../lib/format'
import { Field, Spinner } from '../components/ui'
import { useToast } from '../lib/toast'
import { useAuth } from '../lib/auth'

/* ------------------------------------------------------------------ model */

interface Img {
  url: string
  caption: string
  cover: boolean
}

type F = Record<string, string | boolean>

const EMPTY: F = {
  title: '', description: '', propertyType: '', availability: 'AVAILABLE', featured: false,
  locality: '', address: '', city: 'Hyderabad', state: 'Telangana', pincode: '', latitude: '', longitude: '',
  price: '', priceNegotiable: false, area: '', areaUnit: 'SQFT', plotArea: '', builtUpArea: '', plotDimensions: '',
  bedrooms: '', bathrooms: '', balconies: '', floors: '', floorNumber: '', facing: '', constructionStatus: '',
  possessionDate: '', ageYears: '', officeConfig: '', parking: '', securityDeposit: '', maintenanceCharges: '',
  furnishing: '', leaseDurationMonths: '', availableFrom: '', tenantPreference: '',
  approvalAuthority: '', approvalType: '', approvalNumber: '', reraNumber: '', documentationDetails: '',
  ownerName: '', ownerPhone: '', ownerEmail: '', ownerContactPublic: false,
}

const NUMERIC = ['latitude', 'longitude', 'price', 'area', 'plotArea', 'builtUpArea', 'bedrooms', 'bathrooms', 'balconies', 'floors', 'floorNumber', 'ageYears', 'securityDeposit', 'maintenanceCharges', 'leaseDurationMonths']
const ENUMS = ['availability', 'areaUnit', 'constructionStatus', 'furnishing']

const STEPS = ['Division', 'Category', 'Property type', 'Details', 'Photos', 'Location & approvals', 'Review & publish']

const FACING = ['East', 'West', 'North', 'South', 'North-East', 'North-West', 'South-East', 'South-West', 'Main road']

/* --------------------------------------------------------------- component */

/** API root for the wizard: the console, or a property owner's own listings. */
const ApiBase = createContext('/api/admin')

export default function PropertyWizard({ seller = false }: { seller?: boolean }) {
  const base = seller ? '/api/me/seller' : '/api/admin'
  const backTo = seller ? '/account?tab=listings' : '/admin/properties'
  const { id } = useParams()
  const editing = !!id
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const qc = useQueryClient()
  const toast = useToast()
  const { admin } = useAuth()
  const isStaff = seller || admin?.role === 'STAFF'
  const { data: meta } = useMeta()
  const { data: allTypes } = useQuery({ queryKey: [base, 'types'], queryFn: () => api<PropertyType[]>(`${base}/property-types`) })

  const [step, setStep] = useState(0)
  const [division, setDivision] = useState<Division | null>((sp.get('division') as Division) || null)
  const [category, setCategory] = useState<Category | null>(null)
  const [f, setF] = useState<F>(EMPTY)
  const [images, setImages] = useState<Img[]>([])
  const [amenities, setAmenities] = useState<string[]>([])
  const [custom, setCustom] = useState<Record<string, string>>({})
  const [highlights, setHighlights] = useState<string[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState<null | 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED'>(null)
  const [currentStatus, setCurrentStatus] = useState<string>('DRAFT')
  const [code, setCode] = useState<string | null>(null)
  const { user } = useAuth()
  const subQ = useQuery({ queryKey: ['me', 'subscription'], queryFn: () => api<MySubscription>('/api/me/subscription'), enabled: seller })
  const activePlan = subQ.data?.active ?? null
  const needsPlan = seller && !!subQ.data && (!activePlan || (!editing && subQ.data.listingsUsed >= activePlan.maxListings))
  const [planFor, setPlanFor] = useState<null | 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED'>(null)
  useEffect(() => {
    if (seller && !editing && user) {
      setF((cur) => (cur.ownerName || cur.ownerPhone ? cur : { ...cur, ownerName: user.fullName, ownerPhone: user.mobile ? '+91 ' + user.mobile : '', ownerEmail: user.email ?? '' }))
    }
  }, [seller, editing, user])

  const existing = useQuery({
    queryKey: [base, 'property', id],
    queryFn: () => api<PropertyDetail>(`${base}/properties/${id}`),
    enabled: editing,
  })

  // Load the saved property into the form once, when it arrives (state adjusted during render).
  const [loadedId, setLoadedId] = useState<number | null>(null)
  const p = existing.data
  if (p && loadedId !== p.id) {
    setLoadedId(p.id)
    setDivision(p.division)
    setCategory(p.category)
    // A staff edit waiting for approval is shown instead of the live version, so it can be revised.
    const src = (p.pendingChanges ?? p) as unknown as Record<string, unknown> & {
      images?: { url: string; caption?: string | null; cover: boolean }[]
      amenities?: string[]
      highlights?: string[]
      customValues?: Record<string, string> | null
    }
    const next: F = { ...EMPTY }
    for (const k of Object.keys(EMPTY)) {
      const v = src[k]
      if (v === null || v === undefined) continue
      next[k] = typeof v === 'boolean' ? v : String(v)
    }
    setF(next)
    setImages((src.images ?? []).map((i) => ({ url: i.url, caption: i.caption ?? '', cover: i.cover })))
    setAmenities(src.amenities ?? [])
    setCustom(src.customValues ?? {})
    setHighlights(src.highlights ?? [])
    setCurrentStatus(p.status)
    setCode(p.code)
    setStep(3)
  }

  const types = useMemo(
    () => (allTypes ?? []).filter((t) => t.division === division && t.category === category && (t.active || t.code === f.propertyType)),
    [allTypes, division, category, f.propertyType],
  )
  const type = types.find((t) => t.code === f.propertyType)
  const typeFields = type?.fields ?? []
  const isRental = division === 'RENTALS'
  const isLand = !!type?.isLand
  const hasRooms = !!type?.hasRooms
  const plotish = isLand || f.propertyType === 'VILLA' || f.propertyType === 'INDEPENDENT_HOUSE'

  const set = (k: string, v: string | boolean) => {
    setF((o) => ({ ...o, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: '' }))
  }

  /* -------------------------------------------------- validation per step */
  function validate(s: number): boolean {
    const e: Record<string, string> = {}
    if (s === 0 && !division) e.division = 'Select a division'
    if (s === 1 && !category) e.category = 'Select a category'
    if (s === 2 && !f.propertyType) e.propertyType = 'Select a property type'
    if (s === 3) {
      if (String(f.title).trim().length < 5) e.title = 'Title must be at least 5 characters'
      if (!f.price || Number(f.price) <= 0) e.price = isRental ? 'Enter the monthly rent' : 'Enter the sale price'
      if (!f.area || Number(f.area) <= 0) e.area = 'Enter the area'
      for (const k of NUMERIC) if (f[k] !== '' && isNaN(Number(f[k]))) e[k] = 'Must be a number'
      for (const cf of typeFields) {
        const v = (custom[cf.key] ?? '').trim()
        if (cf.type === 'NUMBER' && v !== '' && isNaN(Number(v.replace(/,/g, '')))) e[`cf_${cf.key}`] = 'Must be a number'
      }
    }
    if (s === 5) {
      if (!String(f.locality).trim()) e.locality = 'Locality is required'
      if (!String(f.city).trim()) e.city = 'City is required'
      if (f.pincode && !/^\d{6}$/.test(String(f.pincode))) e.pincode = 'PIN code must be 6 digits'
    }
    setErrors(e)
    const ok = Object.keys(e).length === 0
    if (!ok) {
      // Bring the first problem into view so the admin knows why nothing advanced.
      requestAnimationFrame(() => document.querySelector('.field-error')?.closest('label, div')?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
    }
    return ok
  }

  function next() {
    if (!validate(step)) return
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function back() {
    setStep((s) => Math.max(s - (editing && s === 3 ? 0 : 1), editing ? 3 : 0))
  }

  /* ------------------------------------------------------- publish checks */
  const checks = [
    { ok: images.length >= MIN_PHOTOS && images.length <= MAX_PHOTOS, l: `At least one photo, up to ${MAX_PHOTOS} (${images.length} added)` },
    { ok: Number(f.price) > 0, l: isRental ? 'Monthly rent' : 'Sale price' },
    { ok: Number(f.area) > 0, l: 'Area' },
    { ok: String(f.description).trim().length >= 30, l: 'Description of 30+ characters' },
    { ok: !!String(f.locality).trim() && !!String(f.city).trim(), l: 'Locality and city' },
    ...(hasRooms ? [{ ok: f.bedrooms !== '', l: 'Bedrooms' }] : []),
    ...typeFields.filter((cf) => cf.required).map((cf) => ({ ok: !!(custom[cf.key] ?? '').trim(), l: cf.label })),
  ]
  const publishable = checks.every((c) => c.ok)

  /* ---------------------------------------------------------------- save */
  /** Owners without a (big enough) plan choose and pay for one at this point, then the listing is sent. */
  function save(status: 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED') {
    if (seller && needsPlan) {
      if (!division || !category || !f.propertyType) return
      if (!validate(3)) {
        setStep(3)
        return
      }
      // check again first: the owner may have bought a plan in another tab
      subQ.refetch().then(({ data: d }) => {
        if (d?.active && (editing || d.listingsUsed < d.active.maxListings)) doSave(status)
        else setPlanFor(status)
      })
      return
    }
    return doSave(status)
  }

  async function doSave(status: 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED') {
    if (!division || !category || !f.propertyType) return
    if (!validate(3)) {
      setStep(3)
      return
    }
    setSaving(status)
    const customValues = Object.fromEntries(typeFields.map((cf) => [cf.key, (custom[cf.key] ?? '').trim()]).filter(([, v]) => v !== ''))
    const body: Record<string, unknown> = { division, category, status, images, amenities, highlights: highlights.filter((h) => h.trim()), customValues }
    for (const [k, v] of Object.entries(f)) {
      if (typeof v === 'boolean') body[k] = v
      else if (v === '') body[k] = null
      else if (NUMERIC.includes(k)) body[k] = Number(v)
      else if (ENUMS.includes(k)) body[k] = v
      else body[k] = String(v).trim()
    }
    try {
      const r = editing
        ? await api<PropertyDetail>(`${base}/properties/${id}`, { method: 'PUT', body })
        : await api<PropertyDetail>(`${base}/properties`, { method: 'POST', body })
      qc.invalidateQueries({ queryKey: ['admin'] })
      qc.invalidateQueries({ queryKey: ['seller'] })
      qc.invalidateQueries({ queryKey: ['properties'] })
      qc.invalidateQueries({ queryKey: ['property', r.code] })
      qc.invalidateQueries({ queryKey: ['meta'] })
      if (isStaff) {
        toast.success('Sent for approval', `${r.code} · ${seller ? 'Our team' : 'An admin'} will review it before it goes live.`)
        nav(backTo)
        return
      }
      toast.success(
        status === 'PUBLISHED' ? 'Property published' : status === 'DRAFT' ? 'Saved as draft' : 'Property unpublished',
        `${r.code} · ${r.title}`,
      )
      nav(`/admin/properties?division=${r.division}`)
    } catch (e) {
      if (seller && e instanceof ApiError && (e.code === 'PLAN_REQUIRED' || e.code === 'PLAN_LIMIT')) {
        subQ.refetch()
        setPlanFor(status)
        return
      }
      if (e instanceof ApiError && e.fields) {
        setErrors(e.fields)
        setStep(3)
      }
      toast.error('Could not save', errorMessage(e))
    } finally {
      setSaving(null)
    }
  }

  if (editing && existing.isLoading) return <div className="grid h-[50vh] place-items-center"><Spinner className="h-7 w-7" /></div>
  if (editing && existing.error) return <p className="text-red-600">{errorMessage(existing.error)}</p>

  return (
    <ApiBase.Provider value={base}>
    <div className={cn('mx-auto max-w-5xl', seller && 'px-4 pb-16 pt-28 sm:px-6 sm:pt-32')}>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <Link to={backTo} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink-900">
            <ArrowLeft className="h-4 w-4" /> {seller ? 'My listings' : 'Properties'}
          </Link>
          <h1 className="mt-2 text-[28px] font-medium sm:text-[32px]">{editing ? `Edit ${code}` : 'List a new property'}</h1>
        </div>
        {division && (
          <span className={cn('badge px-3 py-1.5 text-xs', isRental ? 'bg-gold-500 text-ink-950' : 'bg-ink-900 text-white')}>
            {isRental ? 'Prabha Rentals' : 'Prabha Sales'}
          </span>
        )}
      </div>

      {seller && subQ.data && !activePlan && !editing && (
        <div className="mb-6 flex gap-3 rounded-2xl border border-gold-200 bg-gold-100/70 px-4 py-3.5 text-sm text-ink-900">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" />
          <p><b>No plan yet? No problem.</b> Add your property details and photos first. You'll choose a plan and pay securely at the last step.</p>
        </div>
      )}
      {p?.reviewStatus === 'PENDING' && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <b>Waiting for approval.</b>{' '}
          {seller
            ? p.pendingChanges ? 'Our team is checking your changes. The website shows the earlier version until then.' : 'Our team is checking your listing. It goes live once approved, usually within a few hours.'
            : p.pendingChanges
              ? 'These changes were sent by staff. The website shows the approved version until an admin approves them.'
              : 'This listing was sent by staff and is not on the website yet.'}
        </div>
      )}
      {p?.reviewStatus === 'REJECTED' && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <b>{seller ? 'Changes needed.' : 'Sent back by admin.'}</b> {p.reviewNote || 'Please review the details and submit again.'}
        </div>
      )}

      {/* stepper */}
      <ol className="mb-8 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {STEPS.map((s, i) => {
          const done = i < step
          const reachable = editing ? i >= 3 : i <= step
          return (
            <li key={s} className="flex shrink-0 items-center gap-2">
              <button
                disabled={!reachable}
                onClick={() => reachable && setStep(i)}
                className={cn(
                  'flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                  i === step ? 'border-ink-900 bg-ink-900 text-white' : done ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-line bg-white text-muted',
                  reachable && i !== step && 'hover:border-ink-700',
                )}
              >
                <span className={cn('grid h-5 w-5 place-items-center rounded-full text-[10px]', i === step ? 'bg-gold-500 text-ink-950' : done ? 'bg-emerald-600 text-white' : 'bg-sand')}>
                  {done ? <Check className="h-3 w-3" /> : i + 1}
                </span>
                {s}
              </button>
              {i < STEPS.length - 1 && <ChevronRight className="h-3.5 w-3.5 text-line" />}
            </li>
          )
        })}
      </ol>

      <div className="rounded-2xl border border-line bg-white p-5 sm:p-8">
        {/* STEP 1: division */}
        {step === 0 && (
          <StepIntro title="Which division is this property for?" sub="Sales and rental listings are kept completely separate.">
            <div className="grid gap-4 sm:grid-cols-2">
              {([
                ['SALES', 'Prabha Sales', 'Property to be sold: flats, villas, plots, lands, shops, offices.', Building2],
                ['RENTALS', 'Prabha Rentals', 'Property to be let: homes, villas, offices and shops on rent.', KeyRound],
              ] as const).map(([v, l, d, Icon]) => (
                <BigChoice
                  key={v}
                  active={division === v}
                  onClick={() => {
                    if (division !== v) {
                      setCategory(null)
                      set('propertyType', '')
                    }
                    setDivision(v)
                  }}
                  icon={<Icon className="h-6 w-6" />}
                  title={l}
                  body={d}
                />
              ))}
            </div>
            {errors.division && <p className="field-error mt-3">{errors.division}</p>}
          </StepIntro>
        )}

        {/* STEP 2: category */}
        {step === 1 && (
          <StepIntro title="Select the category" sub="This decides which property types and fields are shown.">
            <div className="grid gap-4 sm:grid-cols-2">
              {([
                ['RESIDENTIAL', 'Residential', 'Flats, apartments, villas, houses, plots and lands.', Home],
                ['COMMERCIAL', 'Commercial', 'Shops, office spaces and commercial buildings.', Store],
              ] as const).map(([v, l, d, Icon]) => (
                <BigChoice
                  key={v}
                  active={category === v}
                  onClick={() => {
                    if (category !== v) set('propertyType', '')
                    setCategory(v)
                  }}
                  icon={<Icon className="h-6 w-6" />}
                  title={l}
                  body={d}
                />
              ))}
            </div>
            {errors.category && <p className="field-error mt-3">{errors.category}</p>}
          </StepIntro>
        )}

        {/* STEP 3: type */}
        {step === 2 && (
          <StepIntro title="Select the property type" sub={`${isRental ? 'Rentals' : 'Sales'} › ${category === 'RESIDENTIAL' ? 'Residential' : 'Commercial'}`}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {types.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    set('propertyType', t.code)
                    set('areaUnit', t.isLand ? (t.code === 'AGRICULTURAL_LAND' ? 'ACRE' : 'SQYD') : 'SQFT')
                  }}
                  className={cn(
                    'rounded-xl border-2 p-4 text-left transition',
                    f.propertyType === t.code ? 'border-ink-900 bg-ink-50' : 'border-line hover:border-ink-200',
                  )}
                >
                  <p className="font-semibold">{t.label}</p>
                  <p className="mt-0.5 text-xs text-muted">{t.description}</p>
                </button>
              ))}
            </div>
            {types.length === 0 && <p className="text-sm text-muted">No active types. Add one under Categories.</p>}
            {errors.propertyType && <p className="field-error mt-3">{errors.propertyType}</p>}
          </StepIntro>
        )}

        {/* STEP 4: details */}
        {step === 3 && (
          <StepIntro title="Property information" sub={`${type?.label ?? ''} · ${isRental ? 'For rent' : 'For sale'}`}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Property title" required error={errors.title} className="sm:col-span-2">
                <input className={inp(errors.title)} value={String(f.title)} onChange={(e) => set('title', e.target.value)} maxLength={160} placeholder="e.g. Prabha Skyline Residences - 3 BHK" />
              </Field>
              <Field label="Description" error={errors.description} hint={`${String(f.description).length}/8000 · at least 30 characters to publish`} className="sm:col-span-2">
                <textarea rows={5} className={inp(errors.description)} value={String(f.description)} onChange={(e) => set('description', e.target.value)} maxLength={8000} placeholder="Describe the property, neighbourhood and what makes it special." />
              </Field>

              <SubHead>{isRental ? 'Rent & charges' : 'Pricing'}</SubHead>
              <Money label={isRental ? 'Monthly rent (₹)' : 'Sale price (₹)'} required k="price" f={f} set={set} error={errors.price} />
              {isRental ? (
                <Money label="Security deposit (₹)" k="securityDeposit" f={f} set={set} error={errors.securityDeposit} />
              ) : (
                <Toggle label="Price negotiable" checked={!!f.priceNegotiable} onChange={(v) => set('priceNegotiable', v)} />
              )}
              <Money label="Maintenance (₹ / month)" k="maintenanceCharges" f={f} set={set} error={errors.maintenanceCharges} />
              {isRental && (
                <>
                  <Num label="Lease duration (months)" k="leaseDurationMonths" f={f} set={set} error={errors.leaseDurationMonths} />
                  <Field label="Available from">
                    <input type="date" className="input" value={String(f.availableFrom)} onChange={(e) => set('availableFrom', e.target.value)} />
                  </Field>
                  <Field label="Tenant preference">
                    <input className="input" value={String(f.tenantPreference)} onChange={(e) => set('tenantPreference', e.target.value)} placeholder="Family, working professionals, corporate…" />
                  </Field>
                </>
              )}

              <SubHead>Size & configuration</SubHead>
              <div className="grid grid-cols-[1fr_120px] gap-2">
                <Num label={isLand ? 'Plot / land area' : 'Area'} required k="area" f={f} set={set} error={errors.area} />
                <Field label="Unit">
                  <select className="input cursor-pointer" value={String(f.areaUnit)} onChange={(e) => set('areaUnit', e.target.value)}>
                    {Object.entries(AREA_UNIT).map(([k, l]) => (
                      <option key={k} value={k}>{l}</option>
                    ))}
                  </select>
                </Field>
              </div>
              {plotish && <Field label="Plot dimensions"><input className="input" value={String(f.plotDimensions)} onChange={(e) => set('plotDimensions', e.target.value)} placeholder="30 ft x 60 ft" /></Field>}
              {plotish && !isLand && <Num label="Plot area (sq.yd)" k="plotArea" f={f} set={set} error={errors.plotArea} />}
              {!isLand && !isRental && <Num label="Built-up area (sq.ft)" k="builtUpArea" f={f} set={set} error={errors.builtUpArea} />}
              {hasRooms && (
                <>
                  <Num label="Bedrooms" required k="bedrooms" f={f} set={set} error={errors.bedrooms} />
                  <Num label="Bathrooms" k="bathrooms" f={f} set={set} error={errors.bathrooms} />
                  <Num label="Balconies" k="balconies" f={f} set={set} error={errors.balconies} />
                </>
              )}
              {!hasRooms && !isLand && <Num label="Washrooms" k="bathrooms" f={f} set={set} error={errors.bathrooms} />}
              {type?.isOffice && (
                <Field label="Office configuration" className="sm:col-span-2">
                  <input className="input" value={String(f.officeConfig)} onChange={(e) => set('officeConfig', e.target.value)} placeholder="e.g. 60 workstations, 3 cabins, 1 conference room" />
                </Field>
              )}
              {!isLand && (
                <>
                  <Num label="Total floors" k="floors" f={f} set={set} error={errors.floors} />
                  <Num label="Floor number" k="floorNumber" f={f} set={set} error={errors.floorNumber} hint="0 = ground floor" />
                  <Field label="Furnishing">
                    <select className="input cursor-pointer" value={String(f.furnishing)} onChange={(e) => set('furnishing', e.target.value)}>
                      <option value="">Not specified</option>
                      {Object.entries(FURNISHING).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                  </Field>
                  <Field label="Parking"><input className="input" value={String(f.parking)} onChange={(e) => set('parking', e.target.value)} placeholder="2 covered" /></Field>
                </>
              )}
              <Field label="Facing">
                <select className="input cursor-pointer" value={String(f.facing)} onChange={(e) => set('facing', e.target.value)}>
                  <option value="">Not specified</option>
                  {FACING.map((x) => <option key={x}>{x}</option>)}
                </select>
              </Field>
              {!isLand && !isRental && (
                <>
                  <Field label="Construction status">
                    <select className="input cursor-pointer" value={String(f.constructionStatus)} onChange={(e) => set('constructionStatus', e.target.value)}>
                      <option value="">Not specified</option>
                      {Object.entries(CONSTRUCTION).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                  </Field>
                  {f.constructionStatus !== 'READY_TO_MOVE' && (
                    <Field label="Possession date">
                      <input type="date" className="input" value={String(f.possessionDate)} onChange={(e) => set('possessionDate', e.target.value)} />
                    </Field>
                  )}
                </>
              )}
              {!isLand && <Num label="Property age (years)" k="ageYears" f={f} set={set} error={errors.ageYears} />}

              <SubHead>Listing</SubHead>
              <Field label="Availability">
                <select className="input cursor-pointer" value={String(f.availability)} onChange={(e) => set('availability', e.target.value)}>
                  {Object.entries(AVAILABILITY)
                    .filter(([k]) => (isRental ? k !== 'SOLD' : k !== 'RENTED'))
                    .map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              </Field>
              {!isStaff && <Toggle label="Mark as featured (shown on homepage)" checked={!!f.featured} onChange={(v) => set('featured', v)} />}

              {typeFields.length > 0 && (
                <>
                  <SubHead>More details</SubHead>
                  {typeFields.map((cf) => (
                    <CustomFieldInput
                      key={cf.key}
                      field={cf}
                      value={custom[cf.key] ?? ''}
                      error={errors[`cf_${cf.key}`]}
                      onChange={(v) => setCustom((c) => ({ ...c, [cf.key]: v }))}
                    />
                  ))}
                  {!isStaff && (
                    <p className="text-xs text-muted sm:col-span-2">
                      These fields are set per property type in <Link to="/admin/categories" className="font-semibold underline">Categories</Link>.
                    </p>
                  )}
                </>
              )}

              <SubHead>Amenities</SubHead>
              <div className="sm:col-span-2">
                <AmenityPicker options={meta?.amenities ?? []} value={amenities} onChange={setAmenities} />
              </div>

              <SubHead>Highlights (up to 6, shown as badges)</SubHead>
              <div className="sm:col-span-2">
                <TagInput value={highlights} onChange={setHighlights} max={6} placeholder="e.g. 5 min to Financial District — press Enter" />
              </div>
            </div>
          </StepIntro>
        )}

        {/* STEP 5: photos */}
        {step === 4 && (
          <StepIntro title="Property photos" sub={`Upload at least one photo (up to ${MAX_PHOTOS}). More good photos get more enquiries. Drag to reorder and pick a cover photo.`}>
            <PhotoManager images={images} setImages={setImages} />
          </StepIntro>
        )}

        {/* STEP 6: location & approvals */}
        {step === 5 && (
          <StepIntro title="Location & approvals" sub="Exact addresses stay private on the website; only locality and city are shown.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Locality / area" required error={errors.locality}>
                <input className={inp(errors.locality)} value={String(f.locality)} onChange={(e) => set('locality', e.target.value)} placeholder="Kokapet" />
              </Field>
              <Field label="City" required error={errors.city}>
                <input className={inp(errors.city)} value={String(f.city)} onChange={(e) => set('city', e.target.value)} />
              </Field>
              <Field label="Full address" className="sm:col-span-2">
                <input className="input" value={String(f.address)} onChange={(e) => set('address', e.target.value)} placeholder="Plot / flat no., street, landmark" />
              </Field>
              <Field label="State"><input className="input" value={String(f.state)} onChange={(e) => set('state', e.target.value)} /></Field>
              <Field label="PIN code" error={errors.pincode}>
                <input className={inp(errors.pincode)} inputMode="numeric" maxLength={6} value={String(f.pincode)} onChange={(e) => set('pincode', e.target.value.replace(/\D/g, ''))} />
              </Field>
              <Num label="Latitude (optional)" k="latitude" f={f} set={set} error={errors.latitude} hint="Used for the map pin" />
              <Num label="Longitude (optional)" k="longitude" f={f} set={set} error={errors.longitude} />

              <SubHead>Approvals & documentation</SubHead>
              <Field label="Approval authority">
                <select className="input cursor-pointer" value={String(f.approvalAuthority)} onChange={(e) => set('approvalAuthority', e.target.value)}>
                  <option value="">None / not applicable</option>
                  {(meta?.approvals ?? []).map((a) => <option key={a}>{a}</option>)}
                </select>
              </Field>
              <Field label="Approval type"><input className="input" value={String(f.approvalType)} onChange={(e) => set('approvalType', e.target.value)} placeholder="HMDA approved layout, RERA registered" /></Field>
              <Field label="Approval / permit number"><input className="input" value={String(f.approvalNumber)} onChange={(e) => set('approvalNumber', e.target.value)} /></Field>
              <Field label="RERA number"><input className="input" value={String(f.reraNumber)} onChange={(e) => set('reraNumber', e.target.value)} /></Field>
              <Field label="Documentation details" className="sm:col-span-2" hint="Title status, link documents, EC, registration notes. Shown on the property page.">
                <textarea rows={3} className="input" value={String(f.documentationDetails)} onChange={(e) => set('documentationDetails', e.target.value)} />
              </Field>

              <SubHead>{seller ? 'Your contact details' : 'Owner details (optional)'}</SubHead>
              <p className="-mt-2 text-sm text-muted sm:col-span-2">
                {seller
                  ? 'Our advisors use these to reach you about enquiries. Switch on “Show owner contact on the website” if buyers and tenants may call you directly.'
                  : 'For properties the owner handles directly. Kept private unless you switch on “Show owner contact on the website”.'}
              </p>
              <Field label="Owner name" error={errors.ownerName}>
                <input className={inp(errors.ownerName)} value={String(f.ownerName)} onChange={(e) => set('ownerName', e.target.value)} />
              </Field>
              <Field label="Owner phone" error={errors.ownerPhone}>
                <input className={inp(errors.ownerPhone)} inputMode="tel" value={String(f.ownerPhone)} onChange={(e) => set('ownerPhone', e.target.value.replace(/[^\d+ ]/g, ''))} placeholder="+91 98765 43210" />
              </Field>
              <Field label="Owner email" error={errors.ownerEmail}>
                <input className={inp(errors.ownerEmail)} type="email" value={String(f.ownerEmail)} onChange={(e) => set('ownerEmail', e.target.value)} />
              </Field>
              <div className="flex items-end">
                <Toggle
                  label="Show owner contact on the website"
                  checked={!!f.ownerContactPublic}
                  onChange={(v) => set('ownerContactPublic', v)}
                />
              </div>
              {!!f.ownerContactPublic && !String(f.ownerPhone).trim() && !String(f.ownerEmail).trim() && (
                <p className="field-error sm:col-span-2">Add the owner’s phone or email to show it on the website.</p>
              )}
            </div>
          </StepIntro>
        )}

        {/* STEP 7: review */}
        {step === 6 && (
          <StepIntro
            title={isStaff ? 'Review & submit' : 'Review & publish'}
            sub={isStaff ? 'Check the preview, then send it to an admin for approval.' : 'Check the preview. Save as a draft any time; publishing requires the checklist.'}
          >
            <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
              <div className="overflow-hidden rounded-2xl border border-line">
                <div className="relative aspect-[16/10] bg-sand">
                  {images[0] ? (
                    <img src={img((images.find((i) => i.cover) ?? images[0]).url, 1000)} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full place-items-center text-sm text-muted">No photos yet</div>
                  )}
                  <span className={cn('badge absolute left-3 top-3', isRental ? 'bg-gold-500 text-ink-950' : 'bg-ink-900 text-white')}>
                    {isRental ? 'For Rent' : 'For Sale'}
                  </span>
                </div>
                <div className="p-5">
                  <p className="font-display text-3xl font-semibold">
                    {f.price ? priceLabel(division!, Number(f.price)) : '—'}
                    {isRental && <span className="ml-1 font-sans text-sm text-muted">/month</span>}
                  </p>
                  <p className="mt-2 text-lg font-semibold">{String(f.title) || 'Untitled property'}</p>
                  <p className="text-sm text-muted">
                    {type?.label} · {[f.locality, f.city].filter(Boolean).join(', ')}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2 text-xs">
                    {f.bedrooms !== '' && <Pill>{String(f.bedrooms)} BHK</Pill>}
                    {f.area !== '' && <Pill>{formatArea(Number(f.area), f.areaUnit as never)}</Pill>}
                    {f.furnishing && <Pill>{FURNISHING[f.furnishing as keyof typeof FURNISHING]}</Pill>}
                    {f.approvalAuthority && <Pill>{String(f.approvalAuthority)} approved</Pill>}
                    {f.featured && <Pill>★ Featured</Pill>}
                  </div>
                  {f.description && <p className="mt-4 line-clamp-4 whitespace-pre-line text-sm text-ink-800/80">{String(f.description)}</p>}
                  {images.length > 1 && (
                    <div className="mt-4 flex gap-2 overflow-x-auto no-scrollbar">
                      {images.slice(1, 8).map((i) => (
                        <img key={i.url} src={img(i.url, 200)} alt="" className="h-14 w-20 shrink-0 rounded-md object-cover" />
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div>
                <div className="rounded-2xl border border-line p-5">
                  <p className="font-sans text-sm font-bold">Publishing checklist</p>
                  <ul className="mt-3 space-y-2.5">
                    {checks.map((c) => (
                      <li key={c.l} className="flex items-center gap-2.5 text-sm">
                        {c.ok ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <XCircle className="h-5 w-5 text-red-500" />}
                        <span className={c.ok ? '' : 'text-red-700'}>{c.l}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {isStaff ? (
                <div className="mt-4 grid gap-3">
                  <p className="rounded-xl bg-sand px-4 py-3 text-sm text-ink-800">
                    {seller
                      ? needsPlan
                        ? activePlan
                          ? `Your ${activePlan.planName} plan's listings are all in use. Choose a bigger plan to add this one; it starts right away.`
                          : 'Last step: choose a plan and pay securely. Your listing goes to our team for review straight after.'
                        : 'Our team checks every listing before it goes live, usually within a few hours.'
                      : 'An admin reviews every listing before it goes on the website.'}
                    {editing && currentStatus === 'PUBLISHED' && ' The live listing stays as it is until your changes are approved.'}
                  </p>
                  <button className={cn('py-3.5', seller && needsPlan ? 'btn-gold' : 'btn-primary')} disabled={!!saving} onClick={() => save('DRAFT')}>
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />} {seller && needsPlan ? 'Choose plan & submit' : seller ? 'Submit for review' : 'Submit for approval'}
                  </button>
                </div>
                ) : (
                <div className="mt-4 grid gap-3">
                  <button className="btn-primary py-3.5" disabled={!publishable || !!saving} onClick={() => save('PUBLISHED')}>
                    {saving === 'PUBLISHED' && <Loader2 className="h-4 w-4 animate-spin" />}
                    {editing && currentStatus === 'PUBLISHED' ? 'Save & keep published' : 'Publish property'}
                  </button>
                  <button className="btn-outline py-3.5" disabled={!!saving} onClick={() => save(editing && currentStatus === 'UNPUBLISHED' ? 'UNPUBLISHED' : 'DRAFT')}>
                    {saving === 'DRAFT' && <Loader2 className="h-4 w-4 animate-spin" />}
                    {editing && currentStatus === 'PUBLISHED' ? 'Move to drafts' : 'Save as draft'}
                  </button>
                  {editing && currentStatus === 'PUBLISHED' && (
                    <button className="btn-ghost text-red-600" disabled={!!saving} onClick={() => save('UNPUBLISHED')}>
                      Unpublish
                    </button>
                  )}
                </div>
                )}
              </div>
            </div>
          </StepIntro>
        )}
      </div>

      {/* footer nav */}
      <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex items-center justify-between gap-3 border-t border-line bg-[#f6f4ef]/95 px-4 py-4 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
        <button className="btn-outline" onClick={back} disabled={step === 0 || (editing && step === 3)}>
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <div className="flex gap-2">
          {step >= 3 && step < 6 && (
            <button className="btn-ghost hidden sm:inline-flex" disabled={!!saving} onClick={() => save(editing && currentStatus !== 'DRAFT' ? (currentStatus as 'PUBLISHED') : 'DRAFT')}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} {seller ? (needsPlan ? 'Choose plan & submit' : 'Submit for review') : isStaff ? 'Submit for approval' : editing ? 'Save changes' : 'Save draft'}
            </button>
          )}
          {step < 6 && (
            <button className="btn-primary" onClick={next}>
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      {planFor && (
        <PlanPicker
          title={activePlan ? 'Upgrade to add this property' : 'Last step: choose your plan'}
          sub={activePlan
            ? `Your ${activePlan.planName} plan allows ${activePlan.maxListings} listing${activePlan.maxListings === 1 ? '' : 's'}, all in use. A bigger plan starts right away.`
            : 'Your property details and photos are saved on this page. Pick a plan and pay securely; we send your listing for review straight after.'}
          minListings={activePlan ? (subQ.data?.listingsUsed ?? 0) + 1 : 1}
          onClose={() => setPlanFor(null)}
          onPaid={async () => {
            const status = planFor
            setPlanFor(null)
            await subQ.refetch()
            toast.success('Payment successful', 'Sending your property for review…')
            doSave(status)
          }}
        />
      )}
    </div>
    </ApiBase.Provider>
  )
}

/* ------------------------------------------------------------- sub-parts */

const inp = (err?: string) => cn('input', err && 'input-error')

function StepIntro({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="animate-fade-up">
      <h2 className="text-2xl font-medium">{title}</h2>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      <div className="mt-6">{children}</div>
    </div>
  )
}

function SubHead({ children }: { children: React.ReactNode }) {
  return <h3 className="mt-3 border-t border-line pt-5 font-sans text-xs font-bold uppercase tracking-[0.16em] text-gold-700 sm:col-span-2">{children}</h3>
}

function BigChoice({ active, onClick, icon, title, body }: { active: boolean; onClick: () => void; icon: React.ReactNode; title: string; body: string }) {
  return (
    <button
      onClick={onClick}
      className={cn('flex items-start gap-4 rounded-2xl border-2 p-5 text-left transition', active ? 'border-ink-900 bg-ink-50' : 'border-line hover:border-ink-200')}
    >
      <span className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-xl', active ? 'bg-ink-900 text-gold-400' : 'bg-sand text-ink-700')}>{icon}</span>
      <span>
        <span className="block text-lg font-semibold">{title}</span>
        <span className="mt-1 block text-sm text-muted">{body}</span>
      </span>
      {active && <CheckCircle2 className="ml-auto h-5 w-5 shrink-0 text-ink-900" />}
    </button>
  )
}

function Num({ label, k, f, set, error, required, hint }: { label: string; k: string; f: F; set: (k: string, v: string) => void; error?: string; required?: boolean; hint?: string }) {
  return (
    <Field label={label} required={required} error={error} hint={hint}>
      <input className={inp(error)} inputMode="decimal" value={String(f[k])} onChange={(e) => set(k, e.target.value.replace(/[^\d.-]/g, ''))} />
    </Field>
  )
}

function Money({ label, k, f, set, error, required }: { label: string; k: string; f: F; set: (k: string, v: string) => void; error?: string; required?: boolean }) {
  const v = Number(f[k])
  return (
    <Field label={label} required={required} error={error} hint={f[k] && !isNaN(v) && v > 0 ? `= ${priceLabel(k === 'price' ? 'SALES' : 'SALES', v)}` : undefined}>
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">₹</span>
        <input className={cn(inp(error), 'pl-8')} inputMode="numeric" value={String(f[k])} onChange={(e) => set(k, e.target.value.replace(/[^\d]/g, ''))} />
      </div>
    </Field>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 self-end rounded-lg border border-line px-4 py-3">
      <span className={cn('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-ink-900' : 'bg-ink-200')}>
        <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition', checked ? 'left-[22px]' : 'left-0.5')} />
      </span>
      <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="text-sm font-semibold">{label}</span>
    </label>
  )
}

function Pill({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-sand px-2.5 py-1 font-semibold text-ink-800">{children}</span>
}

function AmenityPicker({ options, value, onChange }: { options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  const [custom, setCustom] = useState('')
  const all = Array.from(new Set([...options, ...value]))
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {all.map((a) => {
          const on = value.includes(a)
          return (
            <button key={a} type="button" onClick={() => onChange(on ? value.filter((x) => x !== a) : [...value, a])} className={cn('chip', on && 'chip-active')}>
              {on && <Check className="h-3.5 w-3.5" />} {a}
            </button>
          )
        })}
      </div>
      <div className="mt-3 flex max-w-sm gap-2">
        <input className="input" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Add custom amenity" maxLength={60}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              if (custom.trim()) onChange([...value, custom.trim()])
              setCustom('')
            }
          }}
        />
        <button type="button" className="btn-outline" onClick={() => { if (custom.trim()) onChange([...value, custom.trim()]); setCustom('') }}>
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

function TagInput({ value, onChange, max, placeholder }: { value: string[]; onChange: (v: string[]) => void; max: number; placeholder: string }) {
  const [t, setT] = useState('')
  const add = () => {
    const v = t.trim()
    if (v && value.length < max && !value.includes(v)) onChange([...value, v])
    setT('')
  }
  return (
    <div className="rounded-lg border border-line p-2">
      <div className="flex flex-wrap gap-2">
        {value.map((h) => (
          <span key={h} className="inline-flex items-center gap-1 rounded-full bg-gold-100 py-1 pl-3 pr-1.5 text-sm font-semibold text-gold-700">
            {h}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== h))} className="rounded-full p-0.5 hover:bg-gold-200" aria-label={`Remove ${h}`}>
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        ))}
        {value.length < max && (
          <input
            className="min-w-[220px] flex-1 px-2 py-1.5 text-sm outline-none"
            value={t}
            maxLength={160}
            onChange={(e) => setT(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ',') {
                e.preventDefault()
                add()
              }
            }}
            onBlur={add}
            placeholder={placeholder}
          />
        )}
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- photos */

/** Same rule as the server: every published listing has 6-10 HD photos. */
const MIN_PHOTOS = 1
const MAX_PHOTOS = 10

async function compress(file: File, enhance = false): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error(`${file.name}: only JPG, PNG or WebP images are allowed`)
  if (enhance) {
    try {
      // gentle automatic fix: light levels, a little colour and sharpening, HD size
      const bmp = await loadBitmap(file)
      return await toJpeg(renderPhoto(bmp, { ...NO_EDIT, adjust: autoEnhance(bmp, NO_EDIT) }, 2000), 0.88)
    } catch {
      /* fall back to the plain optimisation below */
    }
  }
  try {
    const bmp = await createImageBitmap(file)
    const maxSide = 2000
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
    // Small JPEGs go up as they are. Everything else becomes a JPEG, so the server can make
    // lighter renditions for listing cards (it cannot decode WebP).
    if (file.type === 'image/jpeg' && scale === 1 && file.size < 1.5 * 1024 * 1024) return file
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ffffff' // transparent PNG areas become white, not black
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.84))
    return blob ?? file
  } catch {
    return file
  }
}

function PhotoManager({ images, setImages }: { images: Img[]; setImages: React.Dispatch<React.SetStateAction<Img[]>> }) {
  const uploadBase = useContext(ApiBase)
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [stage, setStage] = useState('')
  const [drag, setDrag] = useState<number | null>(null)
  const [over, setOver] = useState(false)
  const [url, setUrl] = useState('')
  const [enhance, setEnhance] = useState(true)
  const [editing, setEditing] = useState<number | null>(null)

  async function handle(files: FileList | File[]) {
    const room = MAX_PHOTOS - images.length
    if (room <= 0) return toast.error(`Maximum ${MAX_PHOTOS} photos`, 'Remove a photo to add another.')
    const all = Array.from(files)
    const list = all.slice(0, room)
    if (!list.length) return
    if (all.length > room) toast.error(`Only ${room} more photo${room === 1 ? '' : 's'} can be added`, `A listing can have up to ${MAX_PHOTOS} photos. The first ${room} were uploaded.`)
    try {
      setStage('Optimising photos…')
      setProgress(0)
      const form = new FormData()
      for (const file of list) {
        if (file.size > 25 * 1024 * 1024) throw new Error(`${file.name} is larger than 25 MB`)
        const blob = await compress(file, enhance)
        form.append('files', blob, file.name.replace(/\.\w+$/, '') + (blob.type === 'image/jpeg' ? '.jpg' : '.' + file.name.split('.').pop()))
      }
      setStage('Uploading…')
      const res = await uploadFiles<{ url: string }[]>(`${uploadBase}/uploads`, form, setProgress)
      setImages((cur) => {
        const next = [...cur, ...res.map((r) => ({ url: r.url, caption: '', cover: false }))]
        if (!next.some((i) => i.cover) && next[0]) next[0] = { ...next[0], cover: true }
        return next
      })
      toast.success(`${res.length} photo${res.length > 1 ? 's' : ''} uploaded`)
    } catch (e) {
      toast.error('Upload failed', errorMessage(e))
    } finally {
      setProgress(null)
      setStage('')
      if (input.current) input.current.value = ''
    }
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= images.length) return
    setImages((cur) => {
      const n = [...cur]
      const [x] = n.splice(from, 1)
      n.splice(to, 0, x)
      return n
    })
  }

  function setCover(i: number) {
    setImages((cur) => cur.map((x, k) => ({ ...x, cover: k === i })))
  }

  function remove(i: number) {
    setImages((cur) => {
      const n = cur.filter((_, k) => k !== i)
      if (n.length && !n.some((x) => x.cover)) n[0] = { ...n[0], cover: true }
      return n
    })
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault()
          if (drag === null) setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          if (drag === null && e.dataTransfer.files.length) handle(e.dataTransfer.files)
        }}
        className={cn('flex flex-col items-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition', over ? 'border-gold-500 bg-gold-100/50' : 'border-line bg-ivory')}
      >
        {progress !== null ? (
          <div className="w-full max-w-sm">
            <p className="text-sm font-semibold">{stage}</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-sand">
              <div className="h-full rounded-full bg-ink-900 transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-2 text-xs text-muted">{progress}%</p>
          </div>
        ) : (
          <>
            <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-gold-600 shadow-card">
              <UploadCloud className="h-7 w-7" />
            </span>
            <p className="mt-4 font-semibold">Drag photos here or</p>
            <button type="button" className="btn-primary btn-sm mt-3" onClick={() => input.current?.click()}>
              <ImagePlus className="h-4 w-4" /> Choose photos
            </button>
            <p className="mt-3 text-xs text-muted">JPG, PNG or WebP · 1–{MAX_PHOTOS} photos per listing · saved in HD (up to 2000 px), optimised automatically</p>
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold shadow-card">
              <input type="checkbox" className="h-4 w-4 accent-ink-900" checked={enhance} onChange={(e) => setEnhance(e.target.checked)} />
              <Sparkles className="h-3.5 w-3.5 text-gold-600" /> Auto-enhance new photos
            </label>
          </>
        )}
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => e.target.files && handle(e.target.files)} />
      </div>

      <div className="mt-3 flex max-w-xl gap-2">
        <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="…or paste an https:// image URL" />
        <button
          type="button"
          className="btn-outline"
          onClick={() => {
            const u = url.trim()
            if (!/^https:\/\/\S+$/.test(u)) return toast.error('Enter a valid https:// image URL')
            if (images.length >= MAX_PHOTOS) return toast.error(`Maximum ${MAX_PHOTOS} photos`, 'Remove a photo to add another.')
            setImages((cur) => [...cur, { url: u, caption: '', cover: cur.length === 0 }])
            setUrl('')
          }}
        >
          Add
        </button>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm font-semibold">
          {images.length} photo{images.length === 1 ? '' : 's'}
          <span className="ml-1 text-xs font-normal text-muted">of {MAX_PHOTOS}</span>
          <span className={cn('ml-2 text-xs', images.length >= MIN_PHOTOS ? 'text-emerald-700' : 'text-amber-700')}>
            {images.length >= MIN_PHOTOS ? '✓ ready to publish' : 'add a photo to publish'}
          </span>
        </p>
      </div>

      {images.length > 0 && (
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((im, i) => (
            <li
              key={im.url}
              draggable
              onDragStart={() => setDrag(i)}
              onDragEnd={() => setDrag(null)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                e.stopPropagation()
                if (drag !== null && drag !== i) move(drag, i)
                setDrag(null)
              }}
              className={cn('group relative overflow-hidden rounded-xl border-2 bg-white', im.cover ? 'border-gold-500' : 'border-line', drag === i && 'opacity-40')}
            >
              <div className="relative aspect-[4/3]">
                <img src={img(im.url, 400)} alt="" className="h-full w-full object-cover" draggable={false} />
                <span className="absolute left-2 top-2 flex items-center gap-1 rounded-md bg-ink-950/60 px-1.5 py-0.5 text-[11px] font-bold text-white">
                  <GripVertical className="h-3 w-3" /> {i + 1}
                </span>
                {im.cover && <span className="badge absolute right-2 top-2 bg-gold-500 text-ink-950">Cover</span>}
              </div>
              <div className="flex items-center justify-between gap-1 p-1.5">
                <div className="flex">
                  <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} className="rounded p-1.5 text-muted hover:bg-sand disabled:opacity-30" aria-label="Move left">
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => move(i, i + 1)} disabled={i === images.length - 1} className="rounded p-1.5 text-muted hover:bg-sand disabled:opacity-30" aria-label="Move right">
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex">
                  <button type="button" onClick={() => setEditing(i)} className="rounded p-1.5 text-muted hover:bg-sand hover:text-ink-900" title="Edit photo" aria-label="Edit photo">
                    <Wand2 className="h-4 w-4" />
                  </button>
                  {!im.cover && (
                    <button type="button" onClick={() => setCover(i)} className="rounded p-1.5 text-muted hover:bg-gold-100 hover:text-gold-700" title="Set as cover" aria-label="Set as cover">
                      <Star className="h-4 w-4" />
                    </button>
                  )}
                  <button type="button" onClick={() => remove(i)} className="rounded p-1.5 text-muted hover:bg-red-50 hover:text-red-600" title="Remove" aria-label="Remove photo">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing !== null && images[editing] && (
        <PhotoEditor
          src={images[editing].url}
          title={`Edit photo ${editing + 1}`}
          onClose={() => setEditing(null)}
          onSave={async (jpeg) => {
            try {
              const form = new FormData()
              form.append('files', jpeg, 'edited.jpg')
              const [res] = await uploadFiles<{ url: string }[]>(`${uploadBase}/uploads`, form)
              const at = editing
              setImages((cur) => cur.map((im, k) => (k === at ? { ...im, url: res.url } : im)))
              setEditing(null)
              toast.success('Photo updated', 'Save the listing to keep the change.')
            } catch (e) {
              toast.error('Could not save the photo', errorMessage(e))
            }
          }}
        />
      )}
    </div>
  )
}

/** One admin-defined field in the listing form. */
function CustomFieldInput({ field, value, error, onChange }: { field: CustomField; value: string; error?: string; onChange: (v: string) => void }) {
  const label = field.unit ? `${field.label} (${field.unit})` : field.label
  if (field.type === 'YES_NO') {
    return (
      <Field label={label} required={field.required}>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={field.label}>
          {[
            ['true', 'Yes'],
            ['false', 'No'],
            ['', 'Not set'],
          ].map(([v, l]) => (
            <button
              key={l}
              type="button"
              role="radio"
              aria-checked={value === v}
              onClick={() => onChange(v)}
              className={cn('rounded-lg border px-3 py-2.5 text-sm font-semibold transition', value === v ? 'border-ink-900 bg-ink-900 text-white' : 'border-line hover:border-ink-300')}
            >
              {l}
            </button>
          ))}
        </div>
      </Field>
    )
  }
  if (field.type === 'SELECT') {
    return (
      <Field label={label} required={field.required}>
        <select className="input cursor-pointer" value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">Not specified</option>
          {field.options.map((o) => <option key={o}>{o}</option>)}
        </select>
      </Field>
    )
  }
  return (
    <Field label={label} required={field.required} error={error}>
      <input
        className={cn('input', error && 'border-red-400')}
        inputMode={field.type === 'NUMBER' ? 'decimal' : undefined}
        maxLength={field.type === 'TEXT' ? 300 : 20}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  )
}

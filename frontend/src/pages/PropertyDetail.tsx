/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  BedDouble,
  Bath,
  Maximize2,
  MapPin,
  Heart,
  Share2,
  ShieldCheck,
  CheckCircle2,
  Compass,
  Sofa,
  CalendarDays,
  Phone,
  ChevronRight,
  FileCheck2,
  Sparkles,
  Loader2,
  Hash,
  Hammer,
  Ruler,
  Briefcase,
} from 'lucide-react'
import { Gallery } from '../components/Gallery'
import { PropertyCard } from '../components/PropertyCard'
import { EmptyState, Modal, Spinner } from '../components/ui'
import { useMeta, useProperty, useSavedIds, useSimilar, useToggleSave } from '../lib/queries'
import { useAuth } from '../lib/auth'
import { api, errorMessage } from '../lib/api'
import { useToast } from '../lib/toast'
import { AVAILABILITY, CONSTRUCTION, FURNISHING, cn, formatArea, formatDate, formatPrice, img, priceLabel } from '../lib/format'
import type { PropertyDetail as Detail } from '../lib/types'
import { usePageMeta } from '../lib/seo'

export default function PropertyDetail() {
  const { code } = useParams()
  const { data: p, isLoading, error } = useProperty(code)
  const { data: similar } = useSimilar(code)
  const { data: meta } = useMeta()
  const { data: savedIds } = useSavedIds()
  const toggleSave = useToggleSave()
  const toast = useToast()
  const [interestOpen, setInterestOpen] = useState(false)
  const { requireAuth } = useAuth()

  usePageMeta(
    p ? `${p.title} | ${p.code}` : null,
    p ? `${p.division === 'RENTALS' ? 'For rent' : 'For sale'} in ${[p.locality, p.city].filter(Boolean).join(', ')}. ${(p.description ?? '').slice(0, 140)}` : undefined,
  )

  if (isLoading)
    return (
      <div className="grid min-h-[70vh] place-items-center pt-20">
        <Spinner className="h-8 w-8" />
      </div>
    )
  if (error || !p)
    return (
      <div className="container-x pt-32">
        <EmptyState
          title="This property is no longer available"
          body="It may have been sold, rented or unpublished. Explore similar properties instead."
          action={
            <div className="flex gap-3">
              <Link to="/sales" className="btn-primary">Explore Sales</Link>
              <Link to="/rentals" className="btn-outline">Explore Rentals</Link>
            </div>
          }
        />
      </div>
    )

  const isRental = p.division === 'RENTALS'
  const isSaved = !!savedIds?.includes(p.id)
  const phone = meta?.contact?.contact_phone
  const whatsapp = meta?.contact?.whatsapp_number?.replace(/\D/g, '')
  const unavailable = p.availability === 'SOLD' || p.availability === 'RENTED'

  async function onInterested() {
    const ok = await requireAuth('Sign in to share your interest. Our advisor will call you with full details.')
    if (ok) setInterestOpen(true)
  }

  async function share() {
    // The /share link carries this property's photo, title and price for WhatsApp/Facebook previews,
    // then forwards to this page.
    const url = `${window.location.origin}/share/p/${p!.code}`
    try {
      if (navigator.share) await navigator.share({ title: p!.title, url })
      else {
        await navigator.clipboard.writeText(url)
        toast.success('Link copied', 'Share it with family and friends.')
      }
    } catch {
      /* user cancelled */
    }
  }

  const facts = keyFacts(p)
  const specs = specRows(p)

  return (
    <div className="pb-28 pt-[88px] sm:pb-0">
      <div className="container-x">
        <nav className="flex items-center gap-1.5 overflow-hidden py-4 text-xs text-muted" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-ink-900">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <Link to={isRental ? '/rentals' : '/sales'} className="shrink-0 hover:text-ink-900">
            {isRental ? 'Rentals' : 'Sales'}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <Link to={`/${isRental ? 'rentals' : 'sales'}?category=${p.category}&types=${p.propertyType}`} className="shrink-0 hover:text-ink-900">
            {p.propertyTypeLabel}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate text-ink-900">{p.title}</span>
        </nav>

        <Gallery images={p.images} title={p.title} />

        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
          {/* ------------------------------------------------ main column */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn('badge', isRental ? 'bg-gold-500 text-ink-950' : 'bg-ink-900 text-white')}>
                {isRental ? 'For Rent' : 'For Sale'}
              </span>
              <span className="badge bg-sand text-ink-800">{p.category === 'RESIDENTIAL' ? 'Residential' : 'Commercial'}</span>
              <span className="badge bg-sand text-ink-800">{p.propertyTypeLabel}</span>
              {p.approvalAuthority && (
                <span className="badge bg-emerald-50 text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" /> {p.approvalAuthority} approved
                </span>
              )}
              <span className={cn('badge', unavailable ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700')}>
                {AVAILABILITY[p.availability]}
              </span>
            </div>
            <h1 className="mt-4 text-3xl font-medium leading-tight sm:text-[42px]">{p.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-gold-600" />
                {[p.locality, p.city, p.state].filter(Boolean).join(', ')}
              </span>
              <span className="flex items-center gap-1.5">
                <Hash className="h-4 w-4 text-gold-600" /> Property ID <b className="text-ink-900">{p.code}</b>
              </span>
            </div>

            {/* mobile price */}
            <div className="mt-5 rounded-2xl border border-line bg-white p-5 lg:hidden">
              <PriceBlock p={p} />
            </div>

            {/* key facts */}
            {facts.length > 0 && (
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {facts.map((f) => (
                  <div key={f.label} className="rounded-2xl border border-line bg-white p-4">
                    <f.icon className="h-5 w-5 text-gold-600" />
                    <p className="mt-3 text-[15px] font-semibold leading-tight text-ink-900">{f.value}</p>
                    <p className="mt-0.5 text-xs text-muted">{f.label}</p>
                  </div>
                ))}
              </div>
            )}

            {p.highlights.length > 0 && (
              <div className="mt-8 flex flex-wrap gap-2">
                {p.highlights.map((h) => (
                  <span key={h} className="inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-3.5 py-1.5 text-[13px] font-semibold text-gold-700">
                    <Sparkles className="h-3.5 w-3.5" /> {h}
                  </span>
                ))}
              </div>
            )}

            {p.description && (
              <DetailSection title="About this property">
                <div className="prose-pl whitespace-pre-line text-[15px]">{p.description}</div>
              </DetailSection>
            )}

            <DetailSection title={isRental ? 'Rental details' : 'Property details'}>
              <dl className="grid overflow-hidden rounded-2xl border border-line bg-white sm:grid-cols-2">
                {specs.map(([k, v], i) => (
                  <div
                    key={k}
                    className={cn('flex justify-between gap-4 px-5 py-3.5 text-sm', i % 2 === 0 ? 'sm:border-r' : '', 'border-b border-line')}
                  >
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-right font-semibold text-ink-900">{v}</dd>
                  </div>
                ))}
              </dl>
            </DetailSection>

            {p.amenities.length > 0 && (
              <DetailSection title="Amenities & facilities">
                <ul className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
                  {p.amenities.map((a) => (
                    <li key={a} className="flex items-center gap-2.5 text-[14px] text-ink-800">
                      <CheckCircle2 className="h-[18px] w-[18px] shrink-0 text-emerald-600" /> {a}
                    </li>
                  ))}
                </ul>
              </DetailSection>
            )}

            {(p.approvalAuthority || p.approvalType || p.reraNumber || p.documentationDetails) && (
              <DetailSection title="Approvals & documentation">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 sm:p-6">
                  <div className="flex items-start gap-4">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white">
                      <FileCheck2 className="h-5 w-5" />
                    </span>
                    <div className="grid flex-1 gap-3 text-sm sm:grid-cols-2">
                      {p.approvalAuthority && <Info k="Approval authority" v={p.approvalAuthority} />}
                      {p.approvalType && <Info k="Approval type" v={p.approvalType} />}
                      {p.approvalNumber && <Info k="Approval number" v={p.approvalNumber} />}
                      {p.reraNumber && <Info k="RERA number" v={p.reraNumber} />}
                      {p.documentationDetails && (
                        <div className="sm:col-span-2">
                          <Info k="Documentation" v={p.documentationDetails} />
                        </div>
                      )}
                    </div>
                  </div>
                  <p className="mt-4 text-xs text-emerald-800/80">
                    Documents are verified by the Prabha team. Copies are shared with serious buyers after a site visit.
                  </p>
                </div>
              </DetailSection>
            )}

            {p.ownerContactPublic && (
              <div className="lg:hidden">
                <OwnerCard p={p} />
              </div>
            )}

            <DetailSection title="Location">
              <p className="mb-4 flex items-center gap-2 text-sm text-ink-800">
                <MapPin className="h-4 w-4 text-gold-600" />
                {[p.address, p.locality, p.city, p.pincode].filter(Boolean).join(', ')}
              </p>
              <div className="aspect-[16/9] overflow-hidden rounded-2xl border border-line bg-sand">
                <iframe
                  title="Map"
                  loading="lazy"
                  className="h-full w-full"
                  referrerPolicy="no-referrer-when-downgrade"
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(
                    p.latitude && p.longitude ? `${p.latitude},${p.longitude}` : [p.locality, p.city].filter(Boolean).join(', '),
                  )}&z=${p.latitude ? 15 : 13}&output=embed`}
                />
              </div>
              <p className="mt-2 text-xs text-muted">Exact address is shared by our advisor when scheduling a site visit.</p>
            </DetailSection>
          </div>

          {/* ------------------------------------------------- sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-24 space-y-4">
              <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
                <PriceBlock p={p} />
                <button className="btn-primary mt-6 w-full py-3.5 text-[15px]" onClick={onInterested} disabled={unavailable}>
                  {unavailable ? AVAILABILITY[p.availability] : 'Interested in this property'}
                </button>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button className={cn('btn-outline', isSaved && 'border-red-200 text-red-600')} onClick={() => toggleSave(p.id, !isSaved)}>
                    <Heart className={cn('h-4 w-4', isSaved && 'fill-current')} /> {isSaved ? 'Saved' : 'Save'}
                  </button>
                  <button className="btn-outline" onClick={share}>
                    <Share2 className="h-4 w-4" /> Share
                  </button>
                </div>
                {!p.ownerContactPublic && (
                  <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-muted">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    Owner details are kept private. A Prabha advisor will contact you with complete information.
                  </p>
                )}
              </div>
              {p.ownerContactPublic && <OwnerCard p={p} />}
              {(phone || whatsapp) && (
                <div className="rounded-2xl bg-ink-900 p-6 text-white">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">Talk to an advisor</p>
                  <p className="mt-2 text-sm text-white/70">Questions about this property? We usually reply within minutes.</p>
                  <div className="mt-4 grid gap-2">
                    {phone && (
                      <a href={`tel:${phone.replace(/\s/g, '')}`} className="btn-gold">
                        <Phone className="h-4 w-4" /> {phone}
                      </a>
                    )}
                    {whatsapp && (
                      <a
                        href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hi, I'm interested in ${p.title} (${p.code}). ${window.location.href}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-light"
                      >
                        WhatsApp us
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>

        {similar && similar.length > 0 && (
          <section className="mt-20">
            <p className="eyebrow">You may also like</p>
            <h2 className="mt-3 text-3xl font-medium">Similar properties</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {similar.map((s) => (
                <PropertyCard key={s.id} p={s} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* mobile sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/96 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl font-semibold leading-none">
              {priceLabel(p.division, p.price)}
              {isRental && <span className="ml-1 font-sans text-xs text-muted">/mo</span>}
            </p>
            <p className="mt-1 truncate text-xs text-muted">{p.code} · {p.locality}</p>
          </div>
          <button onClick={() => toggleSave(p.id, !isSaved)} className={cn('grid h-12 w-12 place-items-center rounded-lg border border-line', isSaved && 'text-red-500')} aria-label="Save">
            <Heart className={cn('h-5 w-5', isSaved && 'fill-current')} />
          </button>
          <button className="btn-primary h-12 px-5" onClick={onInterested} disabled={unavailable}>
            I'm Interested
          </button>
        </div>
      </div>

      <InterestModal open={interestOpen} onClose={() => setInterestOpen(false)} property={p} />
    </div>
  )
}

function PriceBlock({ p }: { p: Detail }) {
  const isRental = p.division === 'RENTALS'
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted">{isRental ? 'Monthly rent' : 'Sale price'}</p>
      <p className="mt-1 font-display text-4xl font-semibold leading-none">
        {priceLabel(p.division, p.price)}
        {isRental && <span className="ml-1 font-sans text-base font-medium text-muted">/month</span>}
      </p>
      {p.priceNegotiable && <p className="mt-2 text-xs font-semibold text-emerald-700">Price negotiable</p>}
      {isRental && (p.securityDeposit || p.maintenanceCharges) && (
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
          {p.securityDeposit != null && (
            <div>
              <p className="text-xs text-muted">Security deposit</p>
              <p className="font-semibold">{formatPrice(p.securityDeposit)}</p>
            </div>
          )}
          {p.maintenanceCharges != null && (
            <div>
              <p className="text-xs text-muted">Maintenance</p>
              <p className="font-semibold">{formatPrice(p.maintenanceCharges, false)}/mo</p>
            </div>
          )}
        </div>
      )}
      {!isRental && p.price && p.area && p.areaUnit && p.areaUnit !== 'ACRE' && (
        <p className="mt-2 text-xs text-muted">
          ≈ {formatPrice(Math.round(p.price / p.area), false)} per {p.areaUnit === 'SQYD' ? 'sq.yd' : 'sq.ft'}
        </p>
      )}
    </div>
  )
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="mb-5 text-2xl font-medium">{title}</h2>
      {children}
    </section>
  )
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <p className="text-xs text-emerald-800/70">{k}</p>
      <p className="font-semibold text-ink-900">{v}</p>
    </div>
  )
}

function keyFacts(p: Detail) {
  const f: { icon: typeof BedDouble; label: string; value: string }[] = []
  if (p.bedrooms != null) f.push({ icon: BedDouble, label: 'Bedrooms', value: `${p.bedrooms} BHK` })
  if (p.bathrooms != null) f.push({ icon: Bath, label: 'Bathrooms', value: String(p.bathrooms) })
  if (p.area != null) f.push({ icon: Maximize2, label: p.isLand ? 'Plot area' : 'Area', value: formatArea(p.area, p.areaUnit)! })
  if (p.furnishing) f.push({ icon: Sofa, label: 'Furnishing', value: FURNISHING[p.furnishing] })
  if (p.constructionStatus) f.push({ icon: Hammer, label: 'Status', value: CONSTRUCTION[p.constructionStatus] })
  if (p.facing) f.push({ icon: Compass, label: 'Facing', value: p.facing })
  if (p.plotDimensions) f.push({ icon: Ruler, label: 'Dimensions', value: p.plotDimensions })
  if (p.availableFrom) f.push({ icon: CalendarDays, label: 'Available from', value: formatDate(p.availableFrom) })
  if (p.officeConfig) f.push({ icon: Briefcase, label: 'Configuration', value: p.officeConfig.split(',')[0] })
  return f.slice(0, 8)
}

function specRows(p: Detail): [string, string][] {
  const r: [string, string | null | undefined][] = [
    ['Property ID', p.code],
    ['Property type', p.propertyTypeLabel],
    ['Category', p.category === 'RESIDENTIAL' ? 'Residential' : 'Commercial'],
    [p.division === 'RENTALS' ? 'Monthly rent' : 'Sale price', priceLabel(p.division, p.price)],
    ['Security deposit', p.securityDeposit != null ? formatPrice(p.securityDeposit, false) : null],
    ['Maintenance', p.maintenanceCharges != null ? formatPrice(p.maintenanceCharges, false) + ' / month' : null],
    ['Area', formatArea(p.area, p.areaUnit)],
    ['Plot area', p.plotArea != null ? formatArea(p.plotArea, p.isLand ? p.areaUnit : 'SQYD') : null],
    ['Built-up area', p.builtUpArea != null ? formatArea(p.builtUpArea, 'SQFT') : null],
    ['Plot dimensions', p.plotDimensions],
    ['Bedrooms', p.bedrooms != null ? String(p.bedrooms) : null],
    ['Bathrooms', p.bathrooms != null ? String(p.bathrooms) : null],
    ['Balconies', p.balconies != null ? String(p.balconies) : null],
    ['Total floors', p.floors != null ? String(p.floors) : null],
    ['Floor', p.floorNumber != null ? (p.floorNumber === 0 ? 'Ground' : String(p.floorNumber)) : null],
    ['Facing', p.facing],
    ['Office configuration', p.officeConfig],
    ['Furnishing', p.furnishing ? FURNISHING[p.furnishing] : null],
    ['Construction status', p.constructionStatus ? CONSTRUCTION[p.constructionStatus] : null],
    ['Possession', p.possessionDate ? formatDate(p.possessionDate) : null],
    ['Property age', p.ageYears != null ? `${p.ageYears} years` : null],
    ['Parking', p.parking],
    ['Lease duration', p.leaseDurationMonths ? `${p.leaseDurationMonths} months` : null],
    ['Available from', p.availableFrom ? formatDate(p.availableFrom) : null],
    ['Preferred tenants', p.tenantPreference],
    ['Availability', AVAILABILITY[p.availability]],
  ]
  // admin-defined extra fields for this property type (Pets allowed, Water supply, …)
  for (const cf of p.customFields ?? []) {
    const v =
      cf.type === 'YES_NO' ? (cf.value === 'true' ? 'Yes' : 'No')
      : cf.type === 'NUMBER' ? `${Number(cf.value).toLocaleString('en-IN')}${cf.unit ? ` ${cf.unit}` : ''}`
      : cf.value
    r.push([cf.label, v])
  }
  return r.filter((x): x is [string, string] => !!x[1])
}


/* -------------------------------------------------------------- interest */

function InterestModal({ open, onClose, property }: { open: boolean; onClose: () => void; property: Detail }) {
  const { user } = useAuth()
  const toast = useToast()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setDone(null)
      setMessage('')
    }
  }, [open])

  async function submit() {
    setBusy(true)
    try {
      const r = await api<{ id: number; duplicate: boolean; message: string }>('/api/me/enquiries', {
        body: { propertyId: property.id, message: message.trim() || undefined },
      })
      setDone(r.message)
    } catch (e) {
      toast.error('Could not send your interest', errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} size="md" title={done ? undefined : 'Confirm your interest'} labelledBy="interest-title">
      {done ? (
        <div className="px-8 py-10 text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </span>
          <h2 className="mt-5 text-2xl">We've got it!</h2>
          <p className="mt-2 text-muted">{done}</p>
          <div className="mt-7 flex justify-center gap-3">
            <Link to="/account?tab=enquiries" className="btn-outline" onClick={onClose}>
              View my enquiries
            </Link>
            <button className="btn-primary" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      ) : (
        <div className="p-6">
          <div className="flex gap-4 rounded-xl bg-sand p-3">
            <img src={img(property.images[0]?.url, 300)} alt="" className="h-16 w-20 shrink-0 rounded-lg object-cover" />
            <div className="min-w-0">
              <p className="line-clamp-1 font-semibold">{property.title}</p>
              <p className="text-xs text-muted">{property.code} · {property.locality}</p>
              <p className="mt-1 font-display text-lg font-semibold">{priceLabel(property.division, property.price)}</p>
            </div>
          </div>
          <p className="mt-5 text-sm text-muted">A Prabha advisor will contact you using these details:</p>
          <div className="mt-3 grid gap-2 rounded-xl border border-line p-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted">Name</p>
              <p className="font-semibold">{user?.fullName}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Mobile</p>
              <p className="font-semibold">+91 {user?.mobile}</p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted">Email</p>
              <p className="truncate font-semibold">{user?.email}</p>
            </div>
          </div>
          <label className="mt-5 block">
            <span className="field-label">Message (optional)</span>
            <textarea
              rows={3}
              maxLength={1000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="input resize-none"
              placeholder="Preferred visit time, questions about the property…"
            />
          </label>
          <div className="mt-6 flex justify-end gap-3">
            <button className="btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button className="btn-primary" onClick={submit} disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Send my interest
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}

/** Shown only when the listing is handled by the owner and they agreed to share their contact. */
function OwnerCard({ p }: { p: Detail }) {
  const tel = p.ownerPhone?.replace(/[^\d+]/g, '')
  return (
    <div className="rounded-2xl border border-gold-200 bg-gold-100/60 p-6">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-700">Contact the owner directly</p>
      {p.ownerName && <p className="mt-2 text-lg font-semibold text-ink-900">{p.ownerName}</p>}
      <div className="mt-3 grid gap-2">
        {tel && (
          <a href={`tel:${tel}`} className="btn-primary">
            <Phone className="h-4 w-4" /> {p.ownerPhone}
          </a>
        )}
        {p.ownerEmail && (
          <a href={`mailto:${p.ownerEmail}`} className="btn-outline">
            {p.ownerEmail}
          </a>
        )}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted">This property is handled by its owner. Prabha advisors can still help with visits and paperwork.</p>
    </div>
  )
}

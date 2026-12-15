/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ArrowUpRight, Building2, Crown, Eye, Pencil, Plus, Receipt, Sparkles, Trash2 } from 'lucide-react'
import { api, errorMessage } from '../lib/api'
import type { Availability, MySubscription, Page, PropertyCard } from '../lib/types'
import { cn, formatDate, img, priceLabel } from '../lib/format'
import { durationLabel, rupees, TIER } from '../lib/plans'
import { useToast } from '../lib/toast'
import { ConfirmDialog, EmptyState } from '../components/ui'

const DAY = 864e5

/** Account → My listings: the owner's plan, their own listings and payment receipts. */
export function MyListings() {
  const qc = useQueryClient()
  const toast = useToast()
  const sub = useQuery({ queryKey: ['me', 'subscription'], queryFn: () => api<MySubscription>('/api/me/subscription') })
  const list = useQuery({ queryKey: ['seller', 'listings'], queryFn: () => api<Page<PropertyCard>>('/api/me/seller/properties', { query: { size: 48 } }) })
  const [remove, setRemove] = useState<PropertyCard | null>(null)
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['seller'] })
    qc.invalidateQueries({ queryKey: ['me', 'subscription'] })
    qc.invalidateQueries({ queryKey: ['properties'] })
  }
  const del = useMutation({
    mutationFn: (p: PropertyCard) => api(`/api/me/seller/properties/${p.id}`, { method: 'DELETE' }),
    onSuccess: () => { refresh(); setRemove(null); toast.success('Listing deleted') },
    onError: (e) => toast.error('Could not delete', errorMessage(e)),
  })
  const avail = useMutation({
    mutationFn: ({ p, a }: { p: PropertyCard; a: Availability }) => api(`/api/me/seller/properties/${p.id}/availability`, { method: 'PATCH', body: { availability: a } }),
    onSuccess: () => { refresh(); toast.success('Listing updated') },
    onError: (e) => toast.error('Could not update', errorMessage(e)),
  })

  if (sub.isLoading) return <div className="skeleton h-48 w-full rounded-3xl" />
  const s = sub.data
  const active = s?.active
  const items = list.data?.content ?? []
  const lastEnded = !active && s?.history.find((h) => h.status === 'EXPIRED' || h.status === 'ACTIVE')

  if (!active && !items.length && !s?.history.length) {
    return (
      <div className="relative overflow-hidden rounded-[28px] bg-ink-950 p-8 text-white sm:p-12">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-gold-500/25" />
        <div className="relative max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gold-200"><Crown className="h-3.5 w-3.5" /> For property owners</span>
          <h2 className="mt-4 text-3xl font-medium sm:text-4xl">Sell or rent out your property with us</h2>
          <p className="mt-3 text-white/70">Choose a plan, add your property with photos, and our team puts it live, usually within hours.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/account/listings/new" className="btn-gold"><Plus className="h-4 w-4" /> Add your property</Link>
            <Link to="/pricing" className="btn rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"><Sparkles className="h-4 w-4" /> See plans</Link>
          </div>
          <p className="mt-3 text-xs text-white/55">Add details and photos first; choose a plan and pay at the last step.</p>
        </div>
      </div>
    )
  }

  const used = s?.listingsUsed ?? 0
  const full = !!active && used >= active.maxListings
  const daysLeft = active?.endsAt ? Math.max(0, Math.ceil((new Date(active.endsAt).getTime() - Date.now()) / DAY)) : 0

  return (
    <div className="space-y-8">
      {active ? (
        <div className="grid gap-5 rounded-[28px] border border-line bg-white p-6 sm:p-7 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="flex items-start gap-4">
            <span className={cn('grid h-14 w-14 shrink-0 place-items-center rounded-full text-xl font-bold text-ink-950 shadow-[inset_0_-3px_6px_rgba(0,0,0,.18),inset_0_3px_6px_rgba(255,255,255,.5)]', TIER[active.tier].medal)}>{active.planName.charAt(0)}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-muted">Your plan</p>
              <p className="text-2xl font-semibold">{active.planName}</p>
              <p className={cn('mt-1 text-sm', daysLeft <= 7 ? 'font-semibold text-amber-700' : 'text-muted')}>
                Active until {formatDate(active.endsAt)} · {daysLeft} day{daysLeft === 1 ? '' : 's'} left
              </p>
              <div className="mt-4 max-w-sm">
                <div className="flex justify-between text-xs font-semibold"><span>Listings used</span><span>{used} of {active.maxListings}</span></div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sand">
                  <div className={cn('h-full rounded-full transition-all', full ? 'bg-amber-500' : 'bg-emerald-500')} style={{ width: Math.min(100, (used / active.maxListings) * 100) + '%' }} />
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {full ? (
              <Link to="/account/listings/new" className="btn-gold"><Crown className="h-4 w-4" /> Add more (upgrade at the end)</Link>
            ) : (
              <Link to="/account/listings/new" className="btn-primary"><Plus className="h-4 w-4" /> Add property</Link>
            )}
            <Link to="/pricing" className="btn-outline">{daysLeft <= 14 ? 'Renew' : 'Plans'}</Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4 rounded-[28px] border border-amber-200 bg-amber-50 p-6 text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">{lastEnded ? `Your ${lastEnded.planName} plan has ended` : 'No active plan'}</p>
              <p className="mt-0.5 text-sm">Your listings are saved but not shown on the website. Renew to put them back online at once.</p>
            </div>
          </div>
          <Link to="/pricing" className="btn-primary shrink-0">Renew plan</Link>
        </div>
      )}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">My properties</h2>
          {active && !full && <Link to="/account/listings/new" className="btn-outline btn-sm"><Plus className="h-4 w-4" /> Add</Link>}
        </div>
        {list.isLoading ? <div className="skeleton h-32" /> : !items.length ? (
          <EmptyState icon={<Building2 className="h-6 w-6" />} title="No properties yet" body="Add your first property. It goes live after a quick check by our team."
            action={active ? <Link to="/account/listings/new" className="btn-primary"><Plus className="h-4 w-4" /> Add property</Link> : undefined} />
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {items.map((p) => (
              <li key={p.id} className="flex gap-4 rounded-2xl border border-line bg-white p-3 sm:p-4">
                <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-sand sm:h-32 sm:w-36">
                  {p.coverImage ? <img src={img(p.coverImage, 400)} alt="" className="h-full w-full object-cover" /> : <Building2 className="m-auto mt-10 h-8 w-8 text-muted" />}
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex flex-wrap items-center gap-1.5"><StatusBadge p={p} /><span className="text-[11px] text-muted">{p.code}</span></div>
                  <p className="mt-1.5 line-clamp-2 font-semibold leading-snug">{p.title}</p>
                  <p className="text-sm text-muted">{priceLabel(p.division, p.price)} · {p.locality}</p>
                  <div className="mt-auto flex flex-wrap items-center gap-1 pt-2">
                    {p.status === 'PUBLISHED' && (
                      <Link to={`/property/${p.code}`} className="btn-ghost btn-sm"><Eye className="h-4 w-4" /> {p.viewCount} views <ArrowUpRight className="h-3.5 w-3.5" /></Link>
                    )}
                    {active && <Link to={`/account/listings/${p.id}/edit`} className="btn-ghost btn-sm"><Pencil className="h-4 w-4" /> Edit</Link>}
                    {p.status === 'PUBLISHED' && (
                      <select
                        aria-label="Availability"
                        className="h-8 rounded-lg border border-line bg-white px-2 text-xs font-semibold"
                        value={p.availability}
                        onChange={(e) => avail.mutate({ p, a: e.target.value as Availability })}
                      >
                        <option value="AVAILABLE">Available</option>
                        <option value="UNDER_OFFER">Under offer</option>
                        <option value={p.division === 'RENTALS' ? 'RENTED' : 'SOLD'}>{p.division === 'RENTALS' ? 'Rented out' : 'Sold'}</option>
                      </select>
                    )}
                    <button className="btn-ghost btn-sm ml-auto text-red-700 hover:bg-red-50" onClick={() => setRemove(p)} aria-label="Delete listing"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {!!s?.history.length && (
        <section>
          <h2 className="mb-4 text-xl font-semibold">Payments</h2>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
            {s.history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5 text-sm">
                <Receipt className="h-4 w-4 text-muted" />
                <span className="font-semibold">{h.planName}</span>
                <span className="text-muted">{durationLabel(h.durationDays)} · {formatDate(h.startsAt)} – {formatDate(h.endsAt)}</span>
                <span className="ml-auto font-semibold">{h.amountRupees ? rupees(h.amountRupees) : 'Complimentary'}</span>
                {h.paymentId && <span className="w-full font-mono text-[11px] text-muted sm:w-auto">{h.paymentId}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConfirmDialog
        open={!!remove}
        title="Delete this listing?"
        body={<><b>{remove?.title}</b> and its photos are removed permanently. This cannot be undone.</>}
        confirmLabel="Delete listing"
        danger
        busy={del.isPending}
        onConfirm={() => remove && del.mutate(remove)}
        onClose={() => setRemove(null)}
      />
    </div>
  )
}

function StatusBadge({ p }: { p: PropertyCard }) {
  const [c, l] =
    p.availability === 'SOLD' ? ['bg-ink-900 text-white', 'Sold']
    : p.availability === 'RENTED' ? ['bg-ink-900 text-white', 'Rented out']
    : p.reviewStatus === 'REJECTED' ? ['bg-red-50 text-red-700', 'Changes needed']
    : p.reviewStatus === 'PENDING' ? ['bg-amber-50 text-amber-700', p.status === 'PUBLISHED' ? 'Live · edit in review' : 'In review']
    : p.status === 'PUBLISHED' ? ['bg-emerald-50 text-emerald-700', 'Live']
    : ['bg-sand text-muted', 'Offline']
  return <span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-bold', c)}>{l}</span>
}

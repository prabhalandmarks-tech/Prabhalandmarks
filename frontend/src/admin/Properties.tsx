/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, EyeOff, ListPlus, Pencil, Search, Star, Trash2, ExternalLink, MoreHorizontal } from 'lucide-react'
import { api, errorMessage } from '../lib/api'
import type { Availability, ListingStatus, Page, PropertyCard } from '../lib/types'
import { AVAILABILITY, cn, formatArea, formatDate, img, priceLabel } from '../lib/format'
import { ConfirmDialog, EmptyState, ErrorState, Pagination, Spinner } from '../components/ui'
import { ListingBadge, PageHeader, ReviewBadge } from './shared'
import { useAuth } from '../lib/auth'
import { useToast } from '../lib/toast'

export default function Properties() {
  const [sp, setSp] = useSearchParams()
  const qc = useQueryClient()
  const toast = useToast()
  const { admin } = useAuth()
  const isStaff = admin?.role === 'STAFF'
  const [q, setQ] = useState(sp.get('q') ?? '')
  const [toDelete, setToDelete] = useState<PropertyCard | null>(null)
  const [menu, setMenu] = useState<number | null>(null)

  const division = sp.get('division') ?? ''
  const query = {
    division: division || undefined,
    status: sp.get('status') || undefined,
    category: sp.get('category') || undefined,
    q: sp.get('q') || undefined,
    sort: sp.get('sort') || 'updated',
    page: Number(sp.get('page') ?? 0),
    size: 15,
  }
  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['admin', 'properties', query],
    queryFn: () => api<Page<PropertyCard>>('/api/admin/properties', { query }),
    placeholderData: keepPreviousData,
  })

  function set(k: string, v: string | null) {
    const n = new URLSearchParams(sp)
    if (v) n.set(k, v)
    else n.delete(k)
    if (k !== 'page') n.delete('page')
    setSp(n)
  }

  const action = useMutation({
    mutationFn: ({ id, path, body }: { id: number; path: string; body: unknown }) =>
      api(`/api/admin/properties/${id}/${path}`, { method: 'PATCH', body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] })
      qc.invalidateQueries({ queryKey: ['properties'] })
      qc.invalidateQueries({ queryKey: ['meta'] })
    },
    onError: (e) => toast.error('Action failed', errorMessage(e)),
  })

  const del = useMutation({
    mutationFn: (id: number) => api(`/api/admin/properties/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Property deleted')
      setToDelete(null)
      qc.invalidateQueries({ queryKey: ['admin'] })
      qc.invalidateQueries({ queryKey: ['properties'] })
    },
    onError: (e) => toast.error('Delete failed', errorMessage(e)),
  })

  const status = (p: PropertyCard, s: ListingStatus) =>
    action.mutate(
      { id: p.id, path: 'status', body: { status: s } },
      { onSuccess: () => toast.success(s === 'PUBLISHED' ? 'Published' : 'Unpublished', p.title) },
    )

  const title = isStaff ? 'My listings' : division === 'SALES' ? 'Sales Management' : division === 'RENTALS' ? 'Rental Management' : 'All Properties'

  return (
    <>
      <PageHeader
        title={title}
        sub={data ? `${data.totalElements} listing${data.totalElements === 1 ? '' : 's'}` : undefined}
        actions={
          <Link to={`/admin/properties/new${division ? `?division=${division}` : ''}`} className="btn-primary">
            <ListPlus className="h-4 w-4" /> List Property
          </Link>
        }
      />

      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-line bg-white p-3 lg:flex-row lg:items-center">
        <div className="flex gap-1 rounded-xl bg-sand p-1">
          {[
            ['', 'All'],
            ['SALES', 'Sales'],
            ['RENTALS', 'Rentals'],
          ].map(([v, l]) => (
            <button
              key={l}
              onClick={() => set('division', v || null)}
              className={cn('flex-1 rounded-lg px-4 py-2 text-sm font-semibold', division === v ? 'bg-white shadow-card' : 'text-muted hover:text-ink-900')}
            >
              {l}
            </button>
          ))}
        </div>
        <form
          className="relative flex-1"
          onSubmit={(e) => {
            e.preventDefault()
            set('q', q.trim() || null)
          }}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, ID, locality…" className="input pl-9" />
        </form>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <select className="input cursor-pointer sm:w-40" value={sp.get('status') ?? ''} onChange={(e) => set('status', e.target.value || null)}>
            <option value="">All statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="UNPUBLISHED">Unpublished</option>
          </select>
          <select className="input cursor-pointer sm:w-44" value={sp.get('category') ?? ''} onChange={(e) => set('category', e.target.value || null)}>
            <option value="">All categories</option>
            <option value="RESIDENTIAL">Residential</option>
            <option value="COMMERCIAL">Commercial</option>
          </select>
        </div>
      </div>

      {error ? (
        <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="grid h-60 place-items-center"><Spinner /></div>
      ) : !data?.content.length ? (
        <EmptyState
          title="No properties found"
          body="Try a different filter, or add your first listing."
          action={<Link to="/admin/properties/new" className="btn-primary"><ListPlus className="h-4 w-4" /> List Property</Link>}
        />
      ) : (
        <div className={cn('overflow-hidden rounded-2xl border border-line bg-white', isFetching && 'opacity-70')}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-sm">
              <thead className="border-b border-line bg-ivory text-left text-[11px] font-bold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-5 py-3">Property</th>
                  <th className="px-3 py-3">Division</th>
                  <th className="px-3 py-3">Price</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Availability</th>
                  <th className="px-3 py-3 text-center">Featured</th>
                  <th className="px-3 py-3">Updated</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.content.map((p) => (
                  <tr key={p.id} className="hover:bg-ivory/60">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <img src={img(p.coverImage, 200)} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" />
                        <div className="min-w-0">
                          <Link to={`/admin/properties/${p.id}/edit`} className="line-clamp-1 max-w-[280px] font-semibold hover:text-ink-700">
                            {p.title}
                          </Link>
                          <p className="text-xs text-muted">
                            {p.code} · {p.propertyTypeLabel} · {p.locality ?? '—'}
                            {p.area != null && ` · ${formatArea(p.area, p.areaUnit)}`}
                          </p>
                          <p className={cn('text-[11px]', p.imageCount < 1 ? 'font-semibold text-amber-700' : 'text-muted')}>
                            {p.imageCount} photo{p.imageCount === 1 ? '' : 's'}
                            {p.imageCount < 1 && ' · add a photo to publish'} · {p.viewCount} views
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className={cn('badge', p.division === 'SALES' ? 'bg-ink-900 text-white' : 'bg-gold-500 text-ink-950')}>
                        {p.division === 'SALES' ? 'Sales' : 'Rentals'}
                      </span>
                      <p className="mt-1 text-xs text-muted">{p.category === 'RESIDENTIAL' ? 'Residential' : 'Commercial'}</p>
                    </td>
                    <td className="px-3 py-3 font-semibold">
                      {priceLabel(p.division, p.price)}
                      {p.division === 'RENTALS' && <span className="text-xs font-normal text-muted">/mo</span>}
                    </td>
                    <td className="px-3 py-3">
                      <ListingBadge s={p.status} />
                      <ReviewBadge s={p.reviewStatus} edit={p.hasPendingChanges} />
                    </td>
                    <td className="px-3 py-3">
                      {isStaff ? (
                        <span className="text-xs font-semibold">{AVAILABILITY[p.availability]}</span>
                      ) : (
                      <select
                        value={p.availability}
                        onChange={(e) =>
                          action.mutate(
                            { id: p.id, path: 'availability', body: { availability: e.target.value as Availability } },
                            { onSuccess: () => toast.success('Availability updated') },
                          )
                        }
                        className="cursor-pointer rounded-lg border border-line bg-white px-2 py-1.5 text-xs font-semibold"
                      >
                        {(Object.keys(AVAILABILITY) as Availability[])
                          .filter((a) => (p.division === 'SALES' ? a !== 'RENTED' : a !== 'SOLD'))
                          .map((a) => (
                            <option key={a} value={a}>
                              {AVAILABILITY[a]}
                            </option>
                          ))}
                      </select>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center">
                      {isStaff ? (
                        <Star className={cn('mx-auto h-5 w-5', p.featured ? 'fill-current text-gold-500' : 'text-slate-200')} />
                      ) : (
                      <button
                        onClick={() => action.mutate({ id: p.id, path: 'featured', body: { featured: !p.featured } })}
                        className={cn('rounded-lg p-2 transition', p.featured ? 'text-gold-500 hover:bg-gold-100' : 'text-slate-300 hover:bg-sand hover:text-gold-500')}
                        aria-label={p.featured ? 'Unmark featured' : 'Mark featured'}
                        title={p.featured ? 'Featured' : 'Mark as featured'}
                      >
                        <Star className={cn('h-5 w-5', p.featured && 'fill-current')} />
                      </button>
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs text-muted">{formatDate(p.updatedAt)}</td>
                    <td className="px-5 py-3">
                      <div className="relative flex justify-end gap-1">
                        <Link to={`/admin/properties/${p.id}/edit`} className="rounded-lg p-2 text-ink-700 hover:bg-sand" title="Edit">
                          <Pencil className="h-4 w-4" />
                        </Link>
                        {isStaff ? null : p.status === 'PUBLISHED' ? (
                          <button onClick={() => status(p, 'UNPUBLISHED')} className="rounded-lg p-2 text-ink-700 hover:bg-sand" title="Unpublish">
                            <EyeOff className="h-4 w-4" />
                          </button>
                        ) : (
                          <button onClick={() => status(p, 'PUBLISHED')} className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-50" title="Publish">
                            <Eye className="h-4 w-4" />
                          </button>
                        )}
                        <button onClick={() => setMenu(menu === p.id ? null : p.id)} className="rounded-lg p-2 text-ink-700 hover:bg-sand" aria-label="More actions">
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                        {menu === p.id && (
                          <div className="absolute right-0 top-10 z-10 w-48 rounded-xl border border-line bg-white py-1 shadow-lift" onMouseLeave={() => setMenu(null)}>
                            {p.status === 'PUBLISHED' && (
                              <a href={`/property/${p.code}`} target="_blank" rel="noopener" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-sand">
                                <ExternalLink className="h-4 w-4" /> View on website
                              </a>
                            )}
                            {(!isStaff || !p.publishedAt) && (
                            <button
                              onClick={() => {
                                setMenu(null)
                                setToDelete(p)
                              }}
                              className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" /> Delete
                            </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {data && (
        <div className="mt-6">
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => set('page', String(p))} />
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this property?"
        body={
          <>
            <b>{toDelete?.title}</b> ({toDelete?.code}) and its photos will be removed permanently. Enquiries stay in the system
            without the property link. This cannot be undone. Consider <b>unpublishing</b> instead.
          </>
        }
        confirmLabel="Delete permanently"
        danger
        busy={del.isPending}
        onConfirm={() => toDelete && del.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </>
  )
}

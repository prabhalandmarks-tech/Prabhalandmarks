/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, ClipboardCheck, Loader2, Pencil, Undo2 } from 'lucide-react'
import { api, errorMessage } from '../lib/api'
import type { PropertyDetail, ReviewItem } from '../lib/types'
import { cn, formatArea, img, priceLabel, timeAgo } from '../lib/format'
import { EmptyState, ErrorState, Modal, Spinner } from '../components/ui'
import { useToast } from '../lib/toast'
import { PageHeader } from './shared'

export default function Approvals() {
  const qc = useQueryClient()
  const toast = useToast()
  const [rejecting, setRejecting] = useState<ReviewItem | null>(null)
  const [note, setNote] = useState('')

  const query = useQuery({ queryKey: ['admin', 'approvals'], queryFn: () => api<ReviewItem[]>('/api/admin/approvals') })

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin'] })
    qc.invalidateQueries({ queryKey: ['properties'] })
    qc.invalidateQueries({ queryKey: ['meta'] })
  }

  const approve = useMutation({
    mutationFn: ({ item, publish }: { item: ReviewItem; publish: boolean }) =>
      api<PropertyDetail>(`/api/admin/properties/${item.property.id}/approve`, { method: 'POST', body: { publish } }),
    onSuccess: (d, v) => {
      refresh()
      toast.success(v.item.liveEdit ? 'Changes approved and live' : v.publish ? 'Approved and published' : 'Approved (kept as draft)', `${d.code} · ${d.title}`)
    },
    onError: (e) => toast.error('Could not approve', errorMessage(e)),
  })

  const reject = useMutation({
    mutationFn: () => api<PropertyDetail>(`/api/admin/properties/${rejecting!.property.id}/reject`, { method: 'POST', body: { note } }),
    onSuccess: (d) => {
      refresh()
      toast.success('Sent back to staff', d.code)
      setRejecting(null)
      setNote('')
    },
    onError: (e) => toast.error('Could not send back', errorMessage(e)),
  })

  return (
    <div>
      <PageHeader title="Approvals" sub="Listings and changes sent by staff. Nothing reaches the website until you approve it." />

      {query.isLoading ? (
        <div className="grid h-64 place-items-center"><Spinner className="h-7 w-7" /></div>
      ) : query.error ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : !query.data?.length ? (
        <EmptyState icon={<ClipboardCheck className="h-7 w-7" />} title="All caught up" body="There is nothing waiting for approval." />
      ) : (
        <div className="space-y-3">
          {query.data.map((it) => {
            const p = it.property
            const busy = approve.isPending && approve.variables?.item.property.id === p.id
            return (
              <div key={p.id} className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4 shadow-card sm:flex-row sm:items-center">
                <img src={img(p.coverImage, 300)} alt="" className="h-24 w-full shrink-0 rounded-xl bg-sand object-cover sm:w-36" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn('badge', it.liveEdit ? 'bg-sky-100 text-sky-800' : 'bg-amber-100 text-amber-800')}>
                      {it.liveEdit ? 'Edit to a live listing' : 'New listing'}
                    </span>
                    <span className={cn('badge', p.division === 'SALES' ? 'bg-ink-900 text-white' : 'bg-gold-500 text-ink-950')}>
                      {p.division === 'SALES' ? 'Sales' : 'Rentals'}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-1 font-semibold">{p.title}</p>
                  <p className="text-xs text-muted">
                    {p.code} · {p.propertyTypeLabel} · {p.locality ?? '—'}
                    {p.area != null && ` · ${formatArea(p.area, p.areaUnit)}`} · {priceLabel(p.division, p.price)}
                    {p.division === 'RENTALS' && '/mo'} · {p.imageCount} photos
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Sent by <b className="text-ink-900">{it.submittedBy}</b>
                    {it.submittedAt && ` · ${timeAgo(it.submittedAt)}`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 sm:justify-end">
                  <Link to={`/admin/properties/${p.id}/edit`} className="btn-ghost btn-sm" title="Open to check every detail">
                    <Pencil className="h-4 w-4" /> Review
                  </Link>
                  <button className="btn-ghost btn-sm text-red-600" onClick={() => setRejecting(it)}>
                    <Undo2 className="h-4 w-4" /> Send back
                  </button>
                  {!it.liveEdit && (
                    <button className="btn-outline btn-sm" disabled={busy} onClick={() => approve.mutate({ item: it, publish: false })}>
                      Approve as draft
                    </button>
                  )}
                  <button className="btn-primary btn-sm" disabled={busy} onClick={() => approve.mutate({ item: it, publish: !it.liveEdit })}>
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    {it.liveEdit ? 'Approve changes' : 'Approve & publish'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Modal open={!!rejecting} onClose={() => setRejecting(null)} size="sm" title="Send back to staff">
        <div className="p-5 sm:p-6">
        <p className="text-sm text-muted">Tell {rejecting?.submittedBy} what to fix. They see this note when they open the listing.</p>
        <textarea className="input mt-3" rows={4} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Please add clearer photos of the kitchen and the RERA number." />
        <div className="mt-4 flex justify-end gap-2">
          <button className="btn-ghost" onClick={() => setRejecting(null)}>Cancel</button>
          <button className="btn-primary" disabled={reject.isPending} onClick={() => reject.mutate()}>
            {reject.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Send back
          </button>
        </div>
        </div>
      </Modal>
    </div>
  )
}

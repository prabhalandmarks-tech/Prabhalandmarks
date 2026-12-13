/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, EyeOff, Loader2, MessageSquareQuote, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { api, ApiError, errorMessage } from '../lib/api'
import type { Division, Review } from '../lib/types'
import { cn, formatDate } from '../lib/format'
import { ConfirmDialog, EmptyState, ErrorState, Field, Modal, Spinner } from '../components/ui'
import { useToast } from '../lib/toast'
import { PageHeader } from './shared'

/** Customer reviews shown in "What our customers say" on the home page. */
export default function Reviews() {
  const qc = useQueryClient()
  const toast = useToast()
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['admin-reviews'], queryFn: () => api<Review[]>('/api/admin/reviews') })
  const [editing, setEditing] = useState<Review | 'new' | null>(null)
  const [remove, setRemove] = useState<Review | null>(null)
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-reviews'] })
    qc.invalidateQueries({ queryKey: ['reviews'] })
  }

  const toggle = useMutation({
    mutationFn: (r: Review) => api<Review>(`/api/admin/reviews/${r.id}`, { method: 'PUT', body: { ...r, published: !r.published } }),
    onSuccess: (r) => { refresh(); toast.success(r.published ? 'Review shown on the website' : 'Review hidden', r.customerName) },
    onError: (e) => toast.error('Could not update', errorMessage(e)),
  })
  const del = useMutation({
    mutationFn: (r: Review) => api(`/api/admin/reviews/${r.id}`, { method: 'DELETE' }),
    onSuccess: () => { refresh(); setRemove(null); toast.success('Review deleted') },
    onError: (e) => toast.error('Could not delete', errorMessage(e)),
  })

  return (
    <div>
      <PageHeader
        title="Customer reviews"
        sub="Reviews from real buyers and tenants. Published reviews appear on the home page under What our customers say."
        actions={<button className="btn-primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add review</button>}
      />
      {isLoading ? (
        <div className="grid place-items-center py-20"><Spinner /></div>
      ) : error ? (
        <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
      ) : !data?.length ? (
        <EmptyState
          icon={<MessageSquareQuote className="h-7 w-7" />}
          title="No reviews yet"
          body="Add a review after a deal closes, with the customer's permission. Until then the website shows sample stories."
          action={<button className="btn-primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add the first review</button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((r) => (
            <article key={r.id} className={cn('flex min-w-0 flex-col rounded-2xl border bg-white p-5', r.published ? 'border-line' : 'border-dashed border-line opacity-70')}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{r.customerName}</p>
                  <p className="truncate text-xs text-muted">{[r.dealLabel, r.propertyCode].filter(Boolean).join(' · ') || 'No deal details'}</p>
                </div>
                <span className={cn('shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold', r.published ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-sand text-muted')}>
                  {r.published ? 'On website' : 'Hidden'}
                </span>
              </div>
              <Stars n={r.rating} className="mt-3" />
              <p className="mt-2 line-clamp-4 flex-1 text-sm leading-relaxed text-ink-800">{r.body}</p>
              <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                <span className="text-xs text-muted">{r.division === 'SALES' ? 'Sales' : r.division === 'RENTALS' ? 'Rentals' : 'General'} · {formatDate(r.createdAt)}</span>
                <div className="flex gap-1">
                  <IconBtn label={r.published ? 'Hide from website' : 'Show on website'} onClick={() => toggle.mutate(r)}>
                    {r.published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </IconBtn>
                  <IconBtn label="Edit" onClick={() => setEditing(r)}><Pencil className="h-4 w-4" /></IconBtn>
                  <IconBtn label="Delete" onClick={() => setRemove(r)} danger><Trash2 className="h-4 w-4" /></IconBtn>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing && <ReviewForm review={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={refresh} />}
      <ConfirmDialog
        open={!!remove}
        title="Delete this review?"
        body={<>The review from <b>{remove?.customerName}</b> will be removed permanently. To take it off the website for now, hide it instead.</>}
        confirmLabel="Delete"
        danger
        busy={del.isPending}
        onConfirm={() => remove && del.mutate(remove)}
        onClose={() => setRemove(null)}
      />
    </div>
  )
}

function IconBtn({ label, onClick, children, danger }: { label: string; onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick}
      className={cn('grid h-9 w-9 place-items-center rounded-lg text-ink-700 transition hover:bg-sand', danger && 'hover:bg-red-50 hover:text-red-700')}>
      {children}
    </button>
  )
}

export function Stars({ n, className }: { n: number; className?: string }) {
  return (
    <div className={cn('flex gap-0.5 text-gold-500', className)} aria-label={`${n} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => <Star key={i} className={cn('h-4 w-4', i < n ? 'fill-current' : 'text-line')} />)}
    </div>
  )
}

type Form = { customerName: string; dealLabel: string; division: Division | ''; rating: number; body: string; propertyCode: string; published: boolean }

function ReviewForm({ review, onClose, onSaved }: { review: Review | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast()
  const [f, setF] = useState<Form>({
    customerName: review?.customerName ?? '',
    dealLabel: review?.dealLabel ?? '',
    division: review?.division ?? '',
    rating: review?.rating ?? 5,
    body: review?.body ?? '',
    propertyCode: review?.propertyCode ?? '',
    published: review?.published ?? true,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }))

  const save = useMutation({
    mutationFn: () => {
      const body = { ...f, division: f.division || null }
      return review
        ? api<Review>(`/api/admin/reviews/${review.id}`, { method: 'PUT', body })
        : api<Review>('/api/admin/reviews', { method: 'POST', body })
    },
    onSuccess: (r) => { onSaved(); onClose(); toast.success(review ? 'Review updated' : 'Review added', r.published ? 'It now shows on the home page.' : 'It is hidden until you show it.') },
    onError: (e) => {
      if (e instanceof ApiError && e.fields) setErrors(e.fields as Record<string, string>)
      toast.error('Could not save', errorMessage(e))
    },
  })
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!f.customerName.trim()) errs.customerName = 'Enter the customer name'
    if (f.body.trim().length < 10) errs.body = 'Write at least 10 characters'
    setErrors(errs)
    if (!Object.keys(errs).length) save.mutate()
  }

  return (
    <Modal open onClose={onClose} size="lg" title={review ? 'Edit review' : 'Add customer review'}>
      <form onSubmit={submit} className="grid gap-4 px-5 pt-5 sm:grid-cols-2 sm:px-6 sm:pt-6">
        <Field label="Customer name" required error={errors.customerName}>
          <input className="input" value={f.customerName} onChange={set('customerName')} placeholder="Srinivas Reddy" maxLength={80} />
        </Field>
        <Field label="Deal" hint="Shown under the name" error={errors.dealLabel}>
          <input className="input" value={f.dealLabel} onChange={set('dealLabel')} placeholder="Bought a villa in Tellapur" maxLength={120} />
        </Field>
        <Field label="Division" error={errors.division}>
          <select className="input" value={f.division} onChange={set('division')}>
            <option value="">General</option>
            <option value="SALES">Sales (bought)</option>
            <option value="RENTALS">Rentals (rented)</option>
          </select>
        </Field>
        <Field label="Property ID" hint="Optional, e.g. PLS1006" error={errors.propertyCode}>
          <input className="input uppercase" value={f.propertyCode} onChange={set('propertyCode')} maxLength={20} />
        </Field>
        <Field label="Rating" required className="sm:col-span-2">
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setF((p) => ({ ...p, rating: n }))}
                className="grid h-10 w-10 place-items-center rounded-lg transition hover:bg-sand">
                <Star className={cn('h-6 w-6', n <= f.rating ? 'fill-gold-500 text-gold-500' : 'text-line')} />
              </button>
            ))}
          </div>
        </Field>
        <Field label="Review" required className="sm:col-span-2" error={errors.body}>
          <textarea className="input" rows={4} value={f.body} onChange={set('body')} maxLength={1000} placeholder="In the customer's own words" />
        </Field>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" className="h-4 w-4 accent-ink-900" checked={f.published} onChange={(e) => setF((p) => ({ ...p, published: e.target.checked }))} />
          Show on the website
        </label>
        <div className="sticky bottom-0 -mx-5 mt-2 flex justify-end gap-2 border-t border-line bg-white px-5 py-3.5 pb-[max(14px,env(safe-area-inset-bottom))] sm:col-span-2 sm:-mx-6 sm:px-6">
          <button type="button" className="btn-ghost flex-1 sm:flex-none" onClick={onClose}>Cancel</button>
          <button className="btn-primary flex-[2] sm:flex-none" disabled={save.isPending}>
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {review ? 'Save changes' : 'Add review'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

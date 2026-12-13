/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Inbox, Loader2, Mail, MessageCircle, Phone, RefreshCw, Search } from 'lucide-react'
import { api, errorMessage } from '../lib/api'
import type { AdminEnquiry, EnquiryStatus, Page } from '../lib/types'
import { cn, formatDate, img, timeAgo } from '../lib/format'
import { Drawer, EmptyState, ErrorState, Pagination, Spinner } from '../components/ui'
import { useToast } from '../lib/toast'
import { ENQUIRY_STATUS, EnquiryBadge, NotificationLabel, PageHeader } from './shared'

const STATUSES = Object.keys(ENQUIRY_STATUS) as EnquiryStatus[]

export default function Enquiries() {
  const [sp, setSp] = useSearchParams()
  const status = sp.get('status') ?? ''
  const type = sp.get('type') ?? ''
  const page = Number(sp.get('page') ?? 0)
  const [q, setQ] = useState(sp.get('q') ?? '')
  const [open, setOpen] = useState<AdminEnquiry | null>(null)

  const update = (patch: Record<string, string>) => {
    const n = new URLSearchParams(sp)
    for (const [k, v] of Object.entries(patch)) {
      if (v) n.set(k, v)
      else n.delete(k)
    }
    if (!('page' in patch)) n.delete('page')
    setSp(n, { replace: true })
  }

  useEffect(() => {
    const t = setTimeout(() => q !== (sp.get('q') ?? '') && update({ q }), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const query = useQuery({
    queryKey: ['admin', 'enquiries', status, type, sp.get('q') ?? '', page],
    queryFn: () => api<Page<AdminEnquiry>>('/api/admin/enquiries', { query: { status, type, q: sp.get('q') ?? '', page, size: 20 } }),
    placeholderData: keepPreviousData,
  })

  return (
    <div>
      <PageHeader title="Enquiries" sub="Every 'I'm interested' request and contact form submission, with its email status." />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-white p-1 no-scrollbar">
          {['', ...STATUSES].map((s) => (
            <button
              key={s || 'all'}
              onClick={() => update({ status: s })}
              className={cn('shrink-0 rounded-lg px-3.5 py-2 text-sm font-semibold transition', status === s ? 'bg-ink-900 text-white' : 'text-ink-700 hover:bg-sand')}
            >
              {s ? ENQUIRY_STATUS[s as EnquiryStatus].l : 'All'}
            </button>
          ))}
        </div>
        <select className="input w-full cursor-pointer lg:w-48" value={type} onChange={(e) => update({ type: e.target.value })}>
          <option value="">All sources</option>
          <option value="PROPERTY">Property interest</option>
          <option value="GENERAL">Contact form</option>
        </select>
        <div className="relative lg:ml-auto lg:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="input pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, mobile, email, property code" />
        </div>
      </div>

      {query.isLoading ? (
        <div className="grid h-64 place-items-center"><Spinner className="h-7 w-7" /></div>
      ) : query.error ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : !query.data?.content.length ? (
        <EmptyState icon={<Inbox className="h-6 w-6" />} title="No enquiries here" body="New enquiries appear as soon as a customer taps 'I'm interested' or sends the contact form." />
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            <ul className="divide-y divide-line">
              {query.data.content.map((e) => (
                <li key={e.id}>
                  <button onClick={() => setOpen(e)} className="grid w-full gap-3 px-4 py-4 text-left transition hover:bg-ivory sm:grid-cols-[1.1fr_1.4fr_auto] sm:items-center sm:px-5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {e.status === 'NEW' && <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />}
                        <p className="truncate font-semibold">{e.name}</p>
                      </div>
                      <p className="mt-0.5 text-sm text-muted">+91 {e.mobile} · <span className="break-all">{e.email}</span></p>
                    </div>
                    <div className="flex min-w-0 items-center gap-3">
                      {e.property ? (
                        <>
                          <img src={img(e.property.coverImage, 160)} alt="" className="h-11 w-14 shrink-0 rounded-md object-cover" loading="lazy" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{e.property.title}</p>
                            <p className="truncate text-xs text-muted">{e.property.code} · {e.property.division === 'SALES' ? 'Sales' : 'Rentals'} · {e.property.locality}</p>
                          </div>
                        </>
                      ) : (
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">Contact form</p>
                          <p className="truncate text-xs text-muted">{e.message ?? '—'}</p>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-1">
                      <EnquiryBadge s={e.status} />
                      <span className="text-xs text-muted" title={formatDate(e.createdAt, true)}>{timeAgo(e.createdAt)}</span>
                      <NotificationLabel s={e.notificationStatus} />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6">
            <Pagination page={page} totalPages={query.data.totalPages} onChange={(p) => update({ page: String(p) })} />
          </div>
        </>
      )}

      <EnquiryDrawer key={open ? `${open.id}:${open.updatedAt}` : 'none'} enquiry={open} onClose={() => setOpen(null)} onChanged={setOpen} />
    </div>
  )
}

function EnquiryDrawer({ enquiry, onClose, onChanged }: { enquiry: AdminEnquiry | null; onClose: () => void; onChanged: (e: AdminEnquiry) => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  // The drawer is keyed by enquiry id + updatedAt, so this state starts fresh for each enquiry.
  const [status, setStatus] = useState<EnquiryStatus>(enquiry?.status ?? 'NEW')
  const [note, setNote] = useState(enquiry?.adminNote ?? '')

  const save = useMutation({
    mutationFn: () => api<AdminEnquiry>(`/api/admin/enquiries/${enquiry!.id}`, { method: 'PATCH', body: { status, adminNote: note } }),
    onSuccess: (e) => {
      onChanged(e)
      qc.invalidateQueries({ queryKey: ['admin'] })
      toast.success('Enquiry updated')
    },
    onError: (e) => toast.error('Could not update', errorMessage(e)),
  })

  const resend = useMutation({
    mutationFn: () => api<AdminEnquiry>(`/api/admin/enquiries/${enquiry!.id}/resend`, { method: 'POST' }),
    onSuccess: (e) => {
      onChanged(e)
      qc.invalidateQueries({ queryKey: ['admin', 'enquiries'] })
      toast.info('Email notification re-queued', 'Refresh in a few seconds to see the result.')
    },
    onError: (e) => toast.error('Could not resend', errorMessage(e)),
  })

  const e = enquiry
  const dirty = e && (status !== e.status || note !== (e.adminNote ?? ''))

  return (
    <Drawer open={!!e} onClose={onClose} title={e ? `Enquiry #${e.id}` : ''} side="right">
      {e && (
        <div className="space-y-6 p-5">
          <div>
            <p className="text-xl font-semibold">{e.name}</p>
            <p className="text-sm text-muted">Received {formatDate(e.createdAt, true)} IST</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <a href={`tel:+91${e.mobile}`} className="btn-outline btn-sm"><Phone className="h-4 w-4" /> Call</a>
              <a href={`https://wa.me/91${e.mobile}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
              <a href={`mailto:${e.email}`} className="btn-outline btn-sm"><Mail className="h-4 w-4" /> Email</a>
            </div>
            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex gap-2"><dt className="w-16 text-muted">Mobile</dt><dd className="font-semibold">+91 {e.mobile}</dd></div>
              <div className="flex gap-2"><dt className="w-16 text-muted">Email</dt><dd className="break-all font-semibold">{e.email}</dd></div>
            </dl>
          </div>

          {e.property && (
            <Link to={`/property/${e.property.code}`} target="_blank" className="flex gap-3 rounded-xl border border-line p-3 transition hover:border-ink-200">
              <img src={img(e.property.coverImage, 200)} alt="" className="h-16 w-20 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-gold-700">{e.property.code} · {e.property.division === 'SALES' ? 'For sale' : 'For rent'}</p>
                <p className="line-clamp-2 text-sm font-semibold">{e.property.title}</p>
                <p className="text-xs text-muted">{[e.property.locality, e.property.city].filter(Boolean).join(', ')}</p>
              </div>
            </Link>
          )}

          {e.message && (
            <div>
              <p className="field-label">Customer message</p>
              <p className="whitespace-pre-line rounded-xl bg-ivory p-4 text-sm">{e.message}</p>
            </div>
          )}

          <div>
            <p className="field-label">Status</p>
            <div className="grid grid-cols-2 gap-2">
              {STATUSES.map((s) => (
                <button key={s} onClick={() => setStatus(s)} className={cn('rounded-lg border-2 px-3 py-2 text-sm font-semibold transition', status === s ? 'border-ink-900 bg-ink-50' : 'border-line hover:border-ink-200')}>
                  {ENQUIRY_STATUS[s].l}
                </button>
              ))}
            </div>
          </div>
          <label className="block">
            <span className="field-label">Internal note</span>
            <textarea className="input" rows={4} maxLength={2000} value={note} onChange={(ev) => setNote(ev.target.value)} placeholder="Call outcome, site-visit date, follow-up…" />
          </label>
          <button className="btn-primary w-full" disabled={!dirty || save.isPending} onClick={() => save.mutate()}>
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
          </button>

          <div className="rounded-xl border border-line p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Admin email notification</p>
                <NotificationLabel s={e.notificationStatus} />
              </div>
              <button className="btn-outline btn-sm" disabled={resend.isPending} onClick={() => resend.mutate()}>
                {resend.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Resend
              </button>
            </div>
            {e.notificationError && <p className="mt-2 text-xs text-red-600">{e.notificationError}</p>}
          </div>
        </div>
      )}
    </Drawer>
  )
}

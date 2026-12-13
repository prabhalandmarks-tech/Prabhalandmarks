/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import type { ReactNode } from 'react'
import type { EnquiryStatus, ListingStatus, NotificationStatus, ReviewStatus } from '../lib/types'
import { cn } from '../lib/format'

export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="text-[28px] font-medium sm:text-[32px]">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-2xl border border-line bg-white', className)}>
      {title && (
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-sans text-[15px] font-bold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

const LISTING: Record<ListingStatus, string> = {
  PUBLISHED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  DRAFT: 'bg-amber-50 text-amber-700 ring-amber-200',
  UNPUBLISHED: 'bg-slate-100 text-slate-600 ring-slate-200',
}
export function ReviewBadge({ s, edit }: { s: ReviewStatus | null | undefined; edit?: boolean }) {
  if (!s || s === 'APPROVED') return null
  return (
    <span className={cn('badge mt-1 block w-fit', s === 'PENDING' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-700')}>
      {s === 'PENDING' ? (edit ? 'Edit awaiting approval' : 'Awaiting approval') : 'Sent back'}
    </span>
  )
}

export function ListingBadge({ s }: { s: ListingStatus }) {
  return <span className={cn('badge ring-1', LISTING[s])}>{s.toLowerCase()}</span>
}

export const ENQUIRY_STATUS: Record<EnquiryStatus, { l: string; c: string }> = {
  NEW: { l: 'New', c: 'bg-blue-50 text-blue-700 ring-blue-200' },
  CONTACTED: { l: 'Contacted', c: 'bg-amber-50 text-amber-700 ring-amber-200' },
  SITE_VISIT: { l: 'Site visit', c: 'bg-violet-50 text-violet-700 ring-violet-200' },
  CLOSED: { l: 'Closed', c: 'bg-slate-100 text-slate-600 ring-slate-200' },
}
export function EnquiryBadge({ s }: { s: EnquiryStatus }) {
  return <span className={cn('badge ring-1', ENQUIRY_STATUS[s].c)}>{ENQUIRY_STATUS[s].l}</span>
}

const NOTIF: Record<NotificationStatus, string> = {
  SENT: 'text-emerald-700',
  FAILED: 'text-red-600',
  SKIPPED: 'text-amber-700',
  PENDING: 'text-muted',
}
export function NotificationLabel({ s }: { s: NotificationStatus }) {
  return <span className={cn('text-[11px] font-bold uppercase tracking-wider', NOTIF[s])}>Email {s.toLowerCase()}</span>
}

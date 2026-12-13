import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  FileEdit,
  Home,
  KeyRound,
  ListPlus,
  MessageSquareText,
  Store,
  Users,
  CheckCircle2,
  Star,
} from 'lucide-react'
import { api } from '../lib/api'
import type { Dashboard as D } from '../lib/types'
import { formatDate, img, priceLabel, timeAgo, titleCase } from '../lib/format'
import { ErrorState, Spinner } from '../components/ui'
import { EnquiryBadge, ListingBadge, PageHeader, Panel } from './shared'
import { useAuth } from '../lib/auth'

export default function Dashboard() {
  const { admin } = useAuth()
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => api<D>('/api/admin/dashboard'),
    refetchInterval: 60_000,
  })
  if (isLoading) return <div className="grid h-[50vh] place-items-center"><Spinner className="h-7 w-7" /></div>
  if (error || !data) return <ErrorState message={(error as Error)?.message ?? 'Failed'} onRetry={() => refetch()} />

  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const max = Math.max(1, ...data.enquiryTrend.map((t) => t.count))

  const tiles = [
    { l: 'Sales properties', v: data.salesTotal, icon: Building2, to: '/admin/properties?division=SALES', tone: 'bg-ink-900 text-white', icTone: 'bg-white/10 text-gold-400' },
    { l: 'Rental properties', v: data.rentalsTotal, icon: KeyRound, to: '/admin/properties?division=RENTALS', tone: 'bg-gold-500 text-ink-950', icTone: 'bg-ink-950/10 text-ink-950' },
    { l: 'Residential', v: data.residential, icon: Home, to: '/admin/properties?category=RESIDENTIAL' },
    { l: 'Commercial', v: data.commercial, icon: Store, to: '/admin/properties?category=COMMERCIAL' },
    { l: 'Active listings', v: data.published, icon: CheckCircle2, to: '/admin/properties?status=PUBLISHED' },
    { l: 'Draft listings', v: data.drafts, icon: FileEdit, to: '/admin/properties?status=DRAFT' },
    { l: 'Enquiries', v: data.enquiriesTotal, sub: `${data.enquiriesNew} new`, icon: MessageSquareText, to: '/admin/enquiries' },
    { l: 'Registered customers', v: data.customers, icon: Users, to: '/admin/users' },
  ]

  return (
    <>
      <PageHeader
        title={`${greet}, ${admin?.fullName ?? 'Admin'}`}
        sub={`Here is what's happening across Prabha Sales and Prabha Rentals · ${formatDate(new Date().toISOString())}`}
        actions={
          <Link to="/admin/properties/new" className="btn-primary">
            <ListPlus className="h-4 w-4" /> List Property
          </Link>
        }
      />

      {!data.emailConfigured && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>
            <b>Email notifications are off.</b> Enquiries and registrations are saved and listed here, but no email is sent yet.
            To turn emails on, add a Brevo API key as <code>BREVO_API_KEY</code> in the server settings (Render: prabha-api →
            Environment), or SMTP settings on your own server (SMTP_HOST, SMTP_USERNAME, SMTP_PASSWORD).
          </p>
        </div>
      )}

      {data.pendingApprovals > 0 && (
        <Link
          to="/admin/approvals"
          className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-gold-200 bg-gold-100 p-4 text-sm text-ink-900 transition hover:bg-gold-200"
        >
          <span>
            <b>{data.pendingApprovals} listing{data.pendingApprovals === 1 ? '' : 's'} waiting for your approval.</b> Staff submissions go live only after you approve them.
          </span>
          <span className="font-semibold text-gold-700">Review →</span>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {tiles.map((t) => (
          <Link
            key={t.l}
            to={t.to}
            className={`group rounded-2xl border border-line p-4 transition hover:-translate-y-0.5 hover:shadow-card sm:p-5 ${t.tone ?? 'bg-white'}`}
          >
            <div className="flex items-start justify-between">
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${t.icTone ?? 'bg-sand text-gold-700'}`}>
                <t.icon className="h-5 w-5" />
              </span>
              <ArrowRight className="h-4 w-4 opacity-0 transition group-hover:opacity-60" />
            </div>
            <p className="mt-4 font-display text-[34px] font-semibold leading-none">{t.v}</p>
            <p className="mt-1.5 text-[13px] font-medium opacity-70">
              {t.l}
              {t.sub && <span className="ml-1.5 rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-bold text-blue-700">{t.sub}</span>}
            </p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          title="Enquiries · last 14 days"
          action={<span className="text-xs text-muted">{data.enquiriesThisWeek} this week</span>}
        >
          <div className="flex h-56 items-end gap-1.5 px-5 pb-4 pt-6 sm:gap-2.5">
            {data.enquiryTrend.map((t) => (
              <div key={t.date} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                <span className="text-[11px] font-semibold text-ink-700 opacity-0 transition group-hover:opacity-100">{t.count}</span>
                <div
                  className="w-full rounded-t-md bg-ink-900 transition-all group-hover:bg-gold-500"
                  style={{ height: `${Math.max(4, (t.count / max) * 100)}%`, opacity: t.count ? 1 : 0.15 }}
                  title={`${t.count} on ${t.date}`}
                />
                <span className="text-[10px] text-muted">{new Date(t.date).getDate()}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Listing health">
          <div className="space-y-4 p-5">
            {[
              { l: 'Published', v: data.published, c: 'bg-emerald-500' },
              { l: 'Drafts', v: data.drafts, c: 'bg-amber-400' },
              { l: 'Unpublished', v: data.unpublished, c: 'bg-slate-400' },
              { l: 'Featured', v: data.featured, c: 'bg-gold-500', icon: Star },
            ].map((r) => {
              const total = Math.max(1, data.salesTotal + data.rentalsTotal)
              return (
                <div key={r.l}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{r.l}</span>
                    <span className="font-semibold">{r.v}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sand">
                    <div className={`h-full rounded-full ${r.c}`} style={{ width: `${(r.v / total) * 100}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Recent enquiries" action={<Link to="/admin/enquiries" className="text-xs font-semibold text-gold-700 hover:underline">View all</Link>}>
          {data.recentEnquiries.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted">No enquiries yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.recentEnquiries.map((e) => (
                <li key={e.id} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sand text-sm font-bold text-ink-800">{e.name.charAt(0)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{e.name} <span className="font-normal text-muted">· +91 {e.mobile}</span></p>
                    <p className="truncate text-xs text-muted">{e.property ? `${e.property.code} · ${e.property.title}` : 'General enquiry'}</p>
                  </div>
                  <div className="text-right">
                    <EnquiryBadge s={e.status} />
                    <p className="mt-1 text-[11px] text-muted">{timeAgo(e.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recently updated properties" action={<Link to="/admin/properties" className="text-xs font-semibold text-gold-700 hover:underline">View all</Link>}>
          <ul className="divide-y divide-line">
            {data.recentProperties.map((p) => (
              <li key={p.id}>
                <Link to={`/admin/properties/${p.id}/edit`} className="flex items-center gap-3 px-5 py-3 hover:bg-ivory">
                  <img src={img(p.coverImage, 200)} alt="" className="h-11 w-14 shrink-0 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{p.title}</p>
                    <p className="text-xs text-muted">{p.code} · {p.division === 'SALES' ? 'Sales' : 'Rentals'} · {priceLabel(p.division, p.price)}</p>
                  </div>
                  <ListingBadge s={p.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Recent admin activity" className="mt-6" action={<Link to="/admin/activity" className="text-xs font-semibold text-gold-700 hover:underline">Audit log</Link>}>
        <ul className="divide-y divide-line">
          {data.recentActivity.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-sm">
              <span className="font-semibold">{a.actorName ?? 'System'}</span>
              <span className="rounded bg-sand px-1.5 py-0.5 text-[11px] font-bold tracking-wide text-ink-700">{titleCase(a.action)}</span>
              <span className="min-w-0 flex-1 truncate text-muted">{[a.entityId, a.details].filter(Boolean).join(' · ')}</span>
              <span className="text-xs text-muted">{timeAgo(a.createdAt)}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  )
}

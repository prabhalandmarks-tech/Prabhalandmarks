/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ClipboardCheck,
  Eye,
  RefreshCw,
  TrendingDown,
  TrendingUp,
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
import type { Analytics, Dashboard as D } from '../lib/types'
import { BarList, C, Donut, Legend, Sparkline, StackedBars, TrendChart } from './charts'
import { formatDate, img, priceLabel, timeAgo, titleCase } from '../lib/format'
import { ErrorState, Spinner } from '../components/ui'
import { EnquiryBadge, ListingBadge, Panel } from './shared'
import { useAuth } from '../lib/auth'

export default function Dashboard() {
  const { admin } = useAuth()
  const isSuper = admin?.role === 'SUPER_ADMIN'
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => api<D>('/api/admin/dashboard'),
    refetchInterval: 30_000,
  })
  const analytics = useQuery({
    queryKey: ['admin', 'analytics'],
    queryFn: () => api<Analytics>('/api/admin/analytics'),
    refetchInterval: 30_000,
  })
  const [range, setRange] = useState<7 | 14 | 30>(30)
  const now = useNow()
  if (isLoading) return <div className="grid h-[50vh] place-items-center"><Spinner className="h-7 w-7" /></div>
  if (error || !data) return <ErrorState message={(error as Error)?.message ?? 'Failed'} onRetry={() => refetch()} />

  const a = analytics.data
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const days = a?.days.slice(-range) ?? []
  const updatedSec = a ? Math.max(0, Math.round((now - new Date(a.generatedAt).getTime()) / 1000)) : null

  const kpis = [
    {
      l: 'Enquiries · 30 days', v: a?.enquiries30 ?? data.enquiriesTotal, prev: a?.enquiriesPrev30, icon: MessageSquareText, to: '/admin/enquiries',
      spark: a?.days.map((d) => d.sales + d.rentals + d.general), color: C.sales, note: `${data.enquiriesNew} new to follow up`,
    },
    {
      l: 'New customers · 30 days', v: a?.signups30 ?? data.customers, prev: a?.signupsPrev30, icon: Users, to: '/admin/users',
      spark: a?.days.map((d) => d.signups), color: C.rentals, note: `${data.customers} registered in total`,
    },
    {
      l: 'Live listings', v: data.published, icon: CheckCircle2, to: '/admin/properties?status=PUBLISHED',
      note: `${data.salesTotal} sales · ${data.rentalsTotal} rentals`, color: C.published,
    },
    {
      l: 'Property page views', v: a?.totalViews ?? 0, icon: Eye, to: '/admin/properties?sort=views',
      note: a && a.totalViews ? `${((data.enquiriesTotal / a.totalViews) * 100).toFixed(1)}% of views become enquiries` : 'All time', color: C.bar,
    },
  ]

  const small = [
    { l: 'Sales', v: data.salesTotal, icon: Building2, to: '/admin/properties?division=SALES' },
    { l: 'Rentals', v: data.rentalsTotal, icon: KeyRound, to: '/admin/properties?division=RENTALS' },
    { l: 'Residential', v: data.residential, icon: Home, to: '/admin/properties?category=RESIDENTIAL' },
    { l: 'Commercial', v: data.commercial, icon: Store, to: '/admin/properties?category=COMMERCIAL' },
    { l: 'Drafts', v: data.drafts, icon: FileEdit, to: '/admin/properties?status=DRAFT' },
    { l: 'Featured', v: data.featured, icon: Star, to: '/admin/properties' },
  ]

  return (
    <>
      {/* hero header */}
      <div className="relative mb-6 overflow-hidden rounded-3xl bg-ink-950 px-6 py-7 text-white sm:px-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-ink-600/40 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-gold-400">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Live analytics
              {updatedSec != null && <span className="font-medium normal-case tracking-normal text-white/60">· updated {updatedSec < 5 ? 'just now' : `${updatedSec}s ago`}</span>}
            </p>
            <h1 className="mt-3 text-[30px] font-medium leading-tight sm:text-[38px]">{greet}, {admin?.fullName ?? 'Admin'}</h1>
            <p className="mt-1.5 text-sm text-white/65">Prabha Sales &amp; Prabha Rentals at a glance · {formatDate(new Date().toISOString())}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(a?.pendingApprovals ?? data.pendingApprovals) > 0 && (
              <Link to="/admin/approvals" className="btn-gold btn-sm">
                <ClipboardCheck className="h-4 w-4" /> {a?.pendingApprovals ?? data.pendingApprovals} to approve
              </Link>
            )}
            <Link to="/admin/properties/new" className="btn-light btn-sm">
              <ListPlus className="h-4 w-4" /> List Property
            </Link>
            <button onClick={() => { refetch(); analytics.refetch() }} className="btn-light btn-sm" aria-label="Refresh now">
              <RefreshCw className={`h-4 w-4 ${analytics.isFetching ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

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

      {/* KPI tiles */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {kpis.map((k) => {
          const delta = k.prev == null ? null : k.prev === 0 ? (k.v > 0 ? 100 : 0) : Math.round(((k.v - k.prev) / k.prev) * 100)
          return (
            <Link key={k.l} to={k.to} className="group relative overflow-hidden rounded-2xl border border-line bg-white p-3.5 shadow-card transition sm:p-5 hover:-translate-y-0.5 hover:shadow-lift">
              <div className="flex items-center justify-between">
                <span className="grid h-8 w-8 place-items-center rounded-xl sm:h-10 sm:w-10" style={{ background: `${k.color}14`, color: k.color }}>
                  <k.icon className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>
                {delta != null && (
                  <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${delta >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                    {delta >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {delta >= 0 ? '+' : ''}{delta}%
                  </span>
                )}
              </div>
              <p className="mt-3 font-display text-[28px] font-semibold sm:mt-4 sm:text-[36px] leading-none tabular-nums">{k.v.toLocaleString('en-IN')}</p>
              <p className="mt-1.5 text-[12px] font-semibold leading-snug text-ink-800 sm:text-[13px]">{k.l}</p>
              <p className="mt-0.5 hidden text-xs text-muted sm:block">{k.note}{delta != null && ' · vs previous 30 days'}</p>
              {k.spark && <div className="mt-3 -mx-1"><Sparkline values={k.spark} color={k.color} /></div>}
            </Link>
          )
        })}
      </div>

      {/* compact counts */}
      <div className="mt-3 grid grid-cols-2 gap-3 sm:mt-4 sm:grid-cols-3 lg:grid-cols-6">
        {small.map((t) => (
          <Link key={t.l} to={t.to} className="flex items-center gap-3 rounded-xl border border-line bg-white px-3.5 py-3 transition hover:border-ink-200 hover:shadow-card">
            <t.icon className="h-4 w-4 shrink-0 text-gold-700" />
            <span className="min-w-0">
              <b className="block text-lg leading-none tabular-nums">{t.v}</b>
              <span className="text-[11px] font-medium text-muted">{t.l}</span>
            </span>
          </Link>
        ))}
      </div>

      {analytics.error ? (
        <div className="mt-6"><ErrorState message="Charts could not load." onRetry={() => analytics.refetch()} /></div>
      ) : !a ? (
        <div className="mt-6 grid h-72 place-items-center rounded-2xl border border-line bg-white"><Spinner className="h-7 w-7" /></div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1.65fr_1fr]">
            <Panel
              title="Enquiries over time"
              action={
                <div className="flex gap-1 rounded-lg bg-sand p-0.5">
                  {([7, 14, 30] as const).map((r) => (
                    <button key={r} onClick={() => setRange(r)} className={`rounded-md px-2.5 py-1 text-xs font-semibold ${range === r ? 'bg-white shadow-card' : 'text-muted hover:text-ink-900'}`}>
                      {r}d
                    </button>
                  ))}
                </div>
              }
            >
              <div className="px-4 pb-4 pt-3">
                <Legend
                  items={[
                    { label: 'Sales', color: C.sales, value: sum(days, 'sales') },
                    { label: 'Rentals', color: C.rentals, value: sum(days, 'rentals') },
                    { label: 'General', color: C.general, value: sum(days, 'general') },
                  ]}
                />
                <div className="mt-3">
                  <TrendChart
                    dates={days.map((d) => d.date)}
                    series={[
                      { key: 'sales', label: 'Sales', color: C.sales, values: days.map((d) => d.sales) },
                      { key: 'rentals', label: 'Rentals', color: C.rentals, values: days.map((d) => d.rentals) },
                      { key: 'general', label: 'General', color: C.general, values: days.map((d) => d.general) },
                    ]}
                  />
                </div>
              </div>
            </Panel>

            <Panel title="Enquiry pipeline" action={<Link to="/admin/enquiries" className="text-xs font-semibold text-gold-700 hover:underline">Manage</Link>}>
              <div className="p-5">
                <Donut slices={a.enquiryPipeline} colors={C.stages} centerLabel="All enquiries" />
                <p className="mt-4 rounded-lg bg-sand px-3 py-2 text-xs text-ink-800">
                  {closeRate(a.enquiryPipeline)}% of enquiries reach <b>Closed</b>. Move enquiries through stages on the Enquiries page.
                </p>
              </div>
            </Panel>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Panel title="Listings by division">
              <div className="p-5">
                <StackedBars
                  rows={a.listingsByDivision.map((r) => ({
                    label: r.division === 'SALES' ? 'Prabha Sales' : 'Prabha Rentals',
                    values: [r.published, r.drafts, r.unpublished],
                  }))}
                  parts={[
                    { label: 'Published', color: C.published },
                    { label: 'Draft', color: C.draft },
                    { label: 'Unpublished', color: C.unpublished },
                  ]}
                />
              </div>
            </Panel>
            <Panel title="Property types">
              <div className="p-5">
                <BarList items={a.propertyTypes.map((t) => ({ label: t.label, value: t.value }))} />
              </div>
            </Panel>
            <Panel title="Most enquired localities">
              <div className="p-5">
                <BarList items={a.hotLocalities.map((t) => ({ label: t.label, value: t.value }))} color={C.rentals} />
              </div>
            </Panel>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
            <Panel title="Top properties by views" action={<span className="text-xs text-muted">Live listings</span>}>
              {a.topViewed.length === 0 ? (
                <p className="p-8 text-center text-sm text-muted">No live listings yet.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {a.topViewed.map((p, i) => {
                    const max = Math.max(1, a.topViewed[0].views)
                    return (
                      <li key={p.id}>
                        <Link to={`/admin/properties/${p.id}/edit`} className="flex items-center gap-3 px-5 py-3 hover:bg-ivory">
                          <span className="w-5 text-center font-display text-lg font-semibold text-gold-700">{i + 1}</span>
                          <img src={img(p.coverImage, 200)} alt="" className="h-11 w-14 shrink-0 rounded-lg object-cover" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{p.title}</p>
                            <div className="mt-1 flex items-center gap-2">
                              <div className="h-1.5 flex-1 rounded-full bg-sand">
                                <div className="h-full rounded-full" style={{ width: `${(p.views / max) * 100}%`, background: p.division === 'SALES' ? C.sales : C.rentals }} />
                              </div>
                              <span className="text-[11px] text-muted">{p.code}</span>
                            </div>
                          </div>
                          <div className="text-right text-xs">
                            <p><b className="text-sm tabular-nums">{p.views}</b> views</p>
                            <p className="text-muted">{p.enquiries} enquir{p.enquiries === 1 ? 'y' : 'ies'}</p>
                          </div>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Panel>

            <Panel title="Daily new customers" action={<span className="text-xs text-muted">{sum(days, 'signups')} in {range} days</span>}>
              <div className="px-4 pb-4 pt-3">
                <TrendChart dates={days.map((d) => d.date)} series={[{ key: 'signups', label: 'New customers', color: C.rentals, values: days.map((d) => d.signups) }]} height={220} />
              </div>
            </Panel>
          </div>

          {isSuper && (
            <Panel title="Staff performance" className="mt-6" action={<Link to="/admin/staff" className="text-xs font-semibold text-gold-700 hover:underline">Manage staff</Link>}>
              {a.staff.length === 0 ? (
                <p className="p-8 text-center text-sm text-muted">No staff yet. Add employees on the Staff page; their listings show up here.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-sm">
                    <thead className="border-b border-line bg-ivory text-left text-[11px] font-bold uppercase tracking-wider text-muted">
                      <tr>
                        <th className="px-5 py-3">Staff</th>
                        <th className="px-3 py-3">Listings</th>
                        <th className="px-3 py-3">Live</th>
                        <th className="px-3 py-3">Awaiting approval</th>
                        <th className="px-3 py-3">Sent back</th>
                        <th className="w-1/3 px-5 py-3">Approval rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {a.staff.map((s) => {
                        const rate = s.listings ? Math.round((s.published / s.listings) * 100) : 0
                        return (
                          <tr key={s.id} className={s.active ? '' : 'opacity-50'}>
                            <td className="px-5 py-3">
                              <span className="flex items-center gap-2.5">
                                <span className="grid h-8 w-8 place-items-center rounded-full bg-ink-900 text-xs font-bold text-gold-400">{s.name.charAt(0)}</span>
                                <span className="font-semibold">{s.name}</span>
                              </span>
                            </td>
                            <td className="px-3 py-3 tabular-nums">{s.listings}</td>
                            <td className="px-3 py-3 tabular-nums">{s.published}</td>
                            <td className="px-3 py-3 tabular-nums">{s.pending > 0 ? <span className="badge bg-amber-100 text-amber-800">{s.pending}</span> : 0}</td>
                            <td className="px-3 py-3 tabular-nums">{s.rejected}</td>
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-2">
                                <div className="h-2 flex-1 rounded-full bg-sand">
                                  <div className="h-full rounded-full" style={{ width: `${rate}%`, background: C.published }} />
                                </div>
                                <span className="w-9 text-right text-xs font-semibold tabular-nums">{rate}%</span>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          )}
        </>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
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

function sum<K extends 'sales' | 'rentals' | 'general' | 'signups'>(days: Record<K, number>[], k: K) {
  return days.reduce((a, d) => a + d[k], 0)
}

function closeRate(p: { key: string; value: number }[]) {
  const total = p.reduce((a, s) => a + s.value, 0)
  const closed = p.find((s) => s.key === 'CLOSED')?.value ?? 0
  return total ? Math.round((closed / total) * 100) : 0
}

/** Current time, ticking every 5 seconds (for "updated Xs ago"). */
function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 5000)
    return () => clearInterval(t)
  }, [])
  return now
}

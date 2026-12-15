/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, BadgeCheck, CreditCard, Eye, EyeOff, Gift, Loader2, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react'
import { api, ApiError, errorMessage } from '../lib/api'
import type { AdminSubscription, Page, Plan, PlanTier, RevenueSummary, User } from '../lib/types'
import { cn, formatDate } from '../lib/format'
import { durationLabel, perMonth, rupees, TIER } from '../lib/plans'
import { ConfirmDialog, EmptyState, ErrorState, Field, Modal, Spinner } from '../components/ui'
import { useToast } from '../lib/toast'
import { PageHeader } from './shared'

const TIERS: PlanTier[] = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM']

/** Super Admin: owner plans (price, length, listing limit, features) and the payments received. */
export default function Plans() {
  const qc = useQueryClient()
  const toast = useToast()
  const plans = useQuery({ queryKey: ['admin-plans'], queryFn: () => api<Plan[]>('/api/admin/plans') })
  const gateway = useQuery({ queryKey: ['admin-gateway'], queryFn: () => api<{ configured: boolean; testMode: boolean }>('/api/admin/plans/gateway') })
  const summary = useQuery({ queryKey: ['admin-revenue'], queryFn: () => api<RevenueSummary>('/api/admin/subscriptions/summary') })
  const [editing, setEditing] = useState<Plan | 'new' | null>(null)
  const [remove, setRemove] = useState<Plan | null>(null)
  const [granting, setGranting] = useState(false)
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-plans'] })
    qc.invalidateQueries({ queryKey: ['plans'] })
  }

  const toggle = useMutation({
    mutationFn: (p: Plan) => api<Plan>(`/api/admin/plans/${p.id}`, { method: 'PUT', body: { ...p, active: !p.active } }),
    onSuccess: (p) => { refresh(); toast.success(p.active ? 'Plan is on the website' : 'Plan hidden', p.name) },
    onError: (e) => toast.error('Could not update', errorMessage(e)),
  })
  const del = useMutation({
    mutationFn: (p: Plan) => api(`/api/admin/plans/${p.id}`, { method: 'DELETE' }),
    onSuccess: () => { refresh(); setRemove(null); toast.success('Plan deleted') },
    onError: (e) => toast.error('Could not delete', errorMessage(e)),
  })

  return (
    <div>
      <PageHeader
        title="Plans & payments"
        sub="Property owners buy a plan to list their own sale and rental properties. Change prices, length and limits here; it updates the website at once."
        actions={
          <div className="flex flex-wrap gap-2">
            <button className="btn-outline" onClick={() => setGranting(true)}><Gift className="h-4 w-4" /> Give a plan</button>
            <button className="btn-primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> New plan</button>
          </div>
        }
      />

      {gateway.data && !gateway.data.configured && (
        <div className="mb-6 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Online payment is off</p>
            <p className="mt-1">Owners can see the plans but can't pay yet. In Render, open <b>prabha-api → Environment</b> and add <code>RAZORPAY_KEY_ID</code>, <code>RAZORPAY_KEY_SECRET</code> and <code>RAZORPAY_WEBHOOK_SECRET</code> from your Razorpay dashboard. Until then you can still give plans by hand.</p>
          </div>
        </div>
      )}
      {gateway.data?.configured && gateway.data.testMode && (
        <div className="mb-6 flex gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
          <CreditCard className="mt-0.5 h-5 w-5 shrink-0" />
          <p><b>Razorpay test mode:</b> payments are pretend and take no real money. Switch to live keys once Razorpay activates your account.</p>
        </div>
      )}

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Owners with a plan" value={summary.data?.activeSubscribers} />
        <Stat label="Revenue this month" value={summary.data && rupees(summary.data.revenueThisMonthRupees)} />
        <Stat label="Total revenue" value={summary.data && rupees(summary.data.revenueRupees)} />
        <Stat label="Paid orders" value={summary.data?.paidCount} />
      </div>

      <h2 className="mb-3 text-lg font-semibold">Plans</h2>
      {plans.isLoading ? (
        <div className="grid place-items-center py-16"><Spinner /></div>
      ) : plans.error ? (
        <ErrorState message={errorMessage(plans.error)} onRetry={() => plans.refetch()} />
      ) : !plans.data?.length ? (
        <EmptyState icon={<CreditCard className="h-7 w-7" />} title="No plans" body="Create a plan so owners can list their properties."
          action={<button className="btn-primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> New plan</button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {plans.data.map((p) => {
            const t = TIER[p.tier]
            return (
              <article key={p.id} className={cn('relative flex flex-col overflow-hidden rounded-2xl border bg-white', p.active ? 'border-line' : 'border-dashed border-line opacity-70')}>
                <div className={cn('h-1.5', t.medal)} />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className={cn('grid h-10 w-10 place-items-center rounded-full text-sm font-bold text-ink-950 shadow-inner', t.medal)}>{p.name.charAt(0)}</span>
                      <div>
                        <p className="font-semibold">{p.name}</p>
                        <p className={cn('text-[11px] font-bold uppercase tracking-wider', t.text)}>{t.label}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {p.popular && <span className="rounded-full bg-ink-900 px-2 py-0.5 text-[10px] font-bold text-white">Most popular</span>}
                      {!p.active && <span className="rounded-full bg-sand px-2 py-0.5 text-[10px] font-bold text-muted">Hidden</span>}
                    </div>
                  </div>
                  <p className="mt-4 text-3xl font-semibold">{rupees(p.priceRupees)}</p>
                  <p className="text-xs text-muted">{durationLabel(p.durationDays)} · {p.maxListings} listing{p.maxListings === 1 ? '' : 's'} · ≈{rupees(perMonth(p.priceRupees, p.durationDays))}/month</p>
                  <ul className="mt-4 flex-1 space-y-1.5 text-sm">
                    {p.features.slice(0, 5).map((f) => <li key={f} className="flex gap-2"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{f}</li>)}
                  </ul>
                  <div className="mt-4 flex justify-end gap-1 border-t border-line pt-3">
                    <IconBtn label={p.active ? 'Hide from website' : 'Show on website'} onClick={() => toggle.mutate(p)}>{p.active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</IconBtn>
                    <IconBtn label="Edit" onClick={() => setEditing(p)}><Pencil className="h-4 w-4" /></IconBtn>
                    <IconBtn label="Delete" danger onClick={() => setRemove(p)}><Trash2 className="h-4 w-4" /></IconBtn>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <Payments />

      {editing && <PlanForm plan={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={refresh} />}
      {granting && <GrantPlan plans={plans.data ?? []} onClose={() => setGranting(false)} />}
      <ConfirmDialog
        open={!!remove}
        title={`Delete the ${remove?.name} plan?`}
        body="Owners who already bought it keep it until it ends, and their receipts stay. New owners can't buy it. To stop selling it for now, hide it instead."
        confirmLabel="Delete plan"
        danger
        busy={del.isPending}
        onConfirm={() => remove && del.mutate(remove)}
        onClose={() => setRemove(null)}
      />
    </div>
  )
}

function Payments() {
  const [page, setPage] = useState(0)
  const [all, setAll] = useState(false)
  const q = useQuery({
    queryKey: ['admin-payments', page, all],
    queryFn: () => api<Page<AdminSubscription>>('/api/admin/subscriptions', { query: { page, size: 20, all } }),
  })
  const rows = q.data?.content ?? []
  return (
    <section className="mt-10">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Payments</h2>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" className="h-4 w-4 accent-ink-900" checked={all} onChange={(e) => { setAll(e.target.checked); setPage(0) }} />
          Include unfinished payments
        </label>
      </div>
      {q.isLoading ? <div className="skeleton h-40" /> : !rows.length ? (
        <EmptyState icon={<CreditCard className="h-7 w-7" />} title="No payments yet" body="When an owner buys a plan, it shows here with the Razorpay payment ID." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="hidden grid-cols-[1.1fr_1.4fr_1fr_.7fr_.8fr_1.1fr] gap-3 border-b border-line bg-ivory px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted lg:grid">
            <span>Date</span><span>Owner</span><span>Plan</span><span>Amount</span><span>Method</span><span>Status</span>
          </div>
          <ul className="divide-y divide-line">
            {rows.map((s) => (
              <li key={s.id} className="grid gap-1 px-5 py-4 text-sm lg:grid-cols-[1.1fr_1.4fr_1fr_.7fr_.8fr_1.1fr] lg:items-center lg:gap-3">
                <span className="text-muted">{formatDate(s.paidAt ?? s.createdAt, true)}</span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{s.userName}</span>
                  <span className="block truncate text-xs text-muted">{s.userMobile ? '+91 ' + s.userMobile : ''}{s.userEmail ? ' · ' + s.userEmail : ''}</span>
                </span>
                <span className="flex items-center gap-2"><span className={cn('h-3 w-3 rounded-full', TIER[s.tier].medal)} />{s.planName}</span>
                <span className="font-semibold">{s.amountRupees ? rupees(s.amountRupees) : 'Free'}</span>
                <span className="uppercase text-muted">{s.method ?? '–'}</span>
                <span>
                  <StatusPill s={s} />
                  {s.paymentId && <span className="mt-0.5 block truncate font-mono text-[11px] text-muted" title={s.paymentId}>{s.paymentId}</span>}
                </span>
              </li>
            ))}
          </ul>
          {q.data && q.data.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-line px-5 py-3 text-sm">
              <button className="btn-ghost btn-sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
              <span className="text-muted">Page {page + 1} of {q.data.totalPages}</span>
              <button className="btn-ghost btn-sm" disabled={page + 1 >= q.data.totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

function StatusPill({ s }: { s: AdminSubscription }) {
  const live = s.status === 'ACTIVE' && s.endsAt && new Date(s.endsAt) > new Date()
  const map = {
    ACTIVE: live ? ['bg-emerald-50 text-emerald-700', 'Active till ' + formatDate(s.endsAt)] : ['bg-sand text-muted', 'Ended'],
    EXPIRED: ['bg-sand text-muted', 'Ended ' + formatDate(s.endsAt)],
    PENDING: ['bg-amber-50 text-amber-700', 'Not paid yet'],
    FAILED: ['bg-red-50 text-red-700', 'Not completed'],
  }[s.status]
  return <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold', map[0])}>{map[1]}</span>
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-white px-5 py-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value ?? '–'}</p>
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

type Form = { name: string; tagline: string; tier: PlanTier; priceRupees: string; durationDays: string; maxListings: string; features: string; popular: boolean; active: boolean; sortOrder: string }

function PlanForm({ plan, onClose, onSaved }: { plan: Plan | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast()
  const [f, setF] = useState<Form>({
    name: plan?.name ?? '', tagline: plan?.tagline ?? '', tier: plan?.tier ?? 'SILVER',
    priceRupees: String(plan?.priceRupees ?? ''), durationDays: String(plan?.durationDays ?? 90), maxListings: String(plan?.maxListings ?? 5),
    features: plan?.features.join('\n') ?? '', popular: plan?.popular ?? false, active: plan?.active ?? true, sortOrder: String(plan?.sortOrder ?? 0),
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }))
  const body = () => ({
    name: f.name.trim(), tagline: f.tagline.trim() || null, tier: f.tier,
    priceRupees: Number(f.priceRupees), durationDays: Number(f.durationDays), maxListings: Number(f.maxListings),
    features: f.features.split('\n').map((x) => x.trim()).filter(Boolean), popular: f.popular, active: f.active, sortOrder: Number(f.sortOrder) || 0,
  })
  const save = useMutation({
    mutationFn: () => plan ? api<Plan>(`/api/admin/plans/${plan.id}`, { method: 'PUT', body: body() }) : api<Plan>('/api/admin/plans', { method: 'POST', body: body() }),
    onSuccess: (p) => { onSaved(); onClose(); toast.success(plan ? 'Plan updated' : 'Plan created', `${p.name} · ${rupees(p.priceRupees)}`) },
    onError: (e) => { if (e instanceof ApiError && e.fields) setErrors(e.fields as Record<string, string>); toast.error('Could not save', errorMessage(e)) },
  })
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!f.name.trim()) errs.name = 'Enter a name'
    if (!(Number(f.priceRupees) >= 1)) errs.priceRupees = 'Enter a price of ₹1 or more'
    if (!(Number(f.durationDays) >= 1)) errs.durationDays = 'Enter the number of days'
    if (!(Number(f.maxListings) >= 1)) errs.maxListings = 'At least 1'
    setErrors(errs)
    if (!Object.keys(errs).length) save.mutate()
  }
  return (
    <Modal open onClose={onClose} size="lg" title={plan ? `Edit ${plan.name}` : 'New plan'}>
      <form onSubmit={submit} className="grid gap-4 px-5 pt-5 sm:grid-cols-2 sm:px-6 sm:pt-6">
        <Field label="Plan name" required error={errors.name}><input className="input" value={f.name} onChange={set('name')} maxLength={60} placeholder="Gold" /></Field>
        <Field label="Colour">
          <div className="grid grid-cols-4 gap-1.5">
            {TIERS.map((t) => (
              <button key={t} type="button" onClick={() => setF((p) => ({ ...p, tier: t }))} title={TIER[t].label}
                className={cn('flex flex-col items-center gap-1 rounded-lg border py-1.5 text-[11px] font-semibold', f.tier === t ? 'border-ink-900' : 'border-line')}>
                <span className={cn('h-5 w-5 rounded-full', TIER[t].medal)} />{TIER[t].label}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Short description" className="sm:col-span-2"><input className="input" value={f.tagline} onChange={set('tagline')} maxLength={160} placeholder="For builders, agents and investors" /></Field>
        <Field label="Price (₹)" required error={errors.priceRupees}><input className="input" inputMode="numeric" value={f.priceRupees} onChange={set('priceRupees')} placeholder="1499" /></Field>
        <Field label="Listings allowed" required error={errors.maxListings}><input className="input" inputMode="numeric" value={f.maxListings} onChange={set('maxListings')} /></Field>
        <Field label="Length (days)" required error={errors.durationDays} className="sm:col-span-2">
          <div className="flex flex-wrap gap-2">
            <input className="input w-28" inputMode="numeric" value={f.durationDays} onChange={set('durationDays')} />
            {[30, 90, 180, 365].map((d) => (
              <button key={d} type="button" onClick={() => setF((p) => ({ ...p, durationDays: String(d) }))}
                className={cn('rounded-full border px-3 text-sm', f.durationDays === String(d) ? 'border-ink-900 bg-ink-900 text-white' : 'border-line')}>{durationLabel(d)}</button>
            ))}
          </div>
        </Field>
        <Field label="What's included" hint="One per line. Shown as ticks on the pricing page." className="sm:col-span-2" error={errors.features}>
          <textarea className="input" rows={5} value={f.features} onChange={set('features')} placeholder={'Up to 5 property listings\nPriority review'} />
        </Field>
        <Field label="Order on the page" hint="Lower comes first."><input className="input" inputMode="numeric" value={f.sortOrder} onChange={set('sortOrder')} /></Field>
        <div className="grid content-end gap-2 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-ink-900" checked={f.popular} onChange={(e) => setF((p) => ({ ...p, popular: e.target.checked }))} /><Star className="h-4 w-4 text-gold-600" /> Mark as "Most popular"</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-ink-900" checked={f.active} onChange={(e) => setF((p) => ({ ...p, active: e.target.checked }))} /> Show on the website</label>
        </div>
        <div className="sticky bottom-0 -mx-5 mt-2 flex justify-end gap-2 border-t border-line bg-white px-5 py-3.5 sm:col-span-2 sm:-mx-6 sm:px-6">
          <button type="button" className="btn-ghost flex-1 sm:flex-none" onClick={onClose}>Cancel</button>
          <button className="btn-primary flex-[2] sm:flex-none" disabled={save.isPending}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {plan ? 'Save changes' : 'Create plan'}</button>
        </div>
      </form>
    </Modal>
  )
}

/** Gives a customer a plan without online payment (paid in cash or by bank transfer, or as a favour). */
function GrantPlan({ plans, onClose }: { plans: Plan[]; onClose: () => void }) {
  const toast = useToast()
  const qc = useQueryClient()
  const [term, setTerm] = useState('')
  const [user, setUser] = useState<User | null>(null)
  const [planId, setPlanId] = useState<number | null>(plans[0]?.id ?? null)
  const found = useQuery({
    queryKey: ['grant-search', term],
    queryFn: () => api<Page<User>>('/api/admin/users', { query: { q: term, page: 0, size: 6 } }),
    enabled: term.trim().length >= 3,
  })
  const grant = useMutation({
    mutationFn: () => api('/api/admin/subscriptions/grant', { method: 'POST', body: { userId: user!.id, planId } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-payments'] })
      qc.invalidateQueries({ queryKey: ['admin-revenue'] })
      toast.success('Plan given', `${user!.fullName} can now list properties.`)
      onClose()
    },
    onError: (e) => toast.error('Could not give the plan', errorMessage(e)),
  })
  return (
    <Modal open onClose={onClose} size="md" title="Give a plan">
      <div className="grid gap-4 p-5 sm:p-6">
        <p className="text-sm text-muted">For owners who paid in cash or by bank transfer. The plan starts now (or after their current plan) and shows as "Free" in payments.</p>
        {user ? (
          <div className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
            <div><p className="font-semibold">{user.fullName}</p><p className="text-xs text-muted">+91 {user.mobile} · {user.email}</p></div>
            <button className="btn-ghost btn-sm" onClick={() => setUser(null)}>Change</button>
          </div>
        ) : (
          <div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input className="input pl-9" autoFocus value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search customer by name, mobile or email" />
            </div>
            <ul className="mt-2 divide-y divide-line rounded-xl border border-line empty:hidden">
              {(found.data?.content ?? []).map((u) => (
                <li key={u.id}><button type="button" onClick={() => setUser(u)} className="w-full px-4 py-2.5 text-left hover:bg-ivory">
                  <span className="font-semibold">{u.fullName}</span> <span className="text-xs text-muted">+91 {u.mobile}</span>
                </button></li>
              ))}
            </ul>
          </div>
        )}
        <Field label="Plan">
          <select className="input" value={planId ?? ''} onChange={(e) => setPlanId(Number(e.target.value))}>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.maxListings} listings · {durationLabel(p.durationDays)}</option>)}
          </select>
        </Field>
        <div className="flex justify-end gap-2">
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={!user || !planId || grant.isPending} onClick={() => grant.mutate()}>
            {grant.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Give plan
          </button>
        </div>
      </div>
    </Modal>
  )
}

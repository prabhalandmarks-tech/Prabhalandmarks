/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  BadgeCheck, CalendarClock, Camera, CheckCircle2, ChevronDown, ClipboardCheck, CreditCard, Crown, Headphones, Loader2, Lock, Phone, ShieldCheck, Sparkles, Wallet,
} from 'lucide-react'
import { useMeta, usePlans } from '../lib/queries'
import { useAuth } from '../lib/auth'
import { api } from '../lib/api'
import { useCheckout } from '../lib/checkout'
import { durationLabel, perMonth, rupees, TIER } from '../lib/plans'
import { cn, formatDate } from '../lib/format'
import { usePageMeta } from '../lib/seo'
import type { MySubscription, Plan } from '../lib/types'
import { Modal } from '../components/ui'

const STEPS = [
  { icon: Crown, t: 'Choose a plan', d: 'Pick Bronze, Silver or Gold by how many properties you have. Or add your property first and choose at the end.' },
  { icon: Lock, t: 'Pay securely', d: 'UPI, cards, net banking or wallets through Razorpay.' },
  { icon: Camera, t: 'Add your property', d: 'Details, location and photos. Our editor makes photos shine.' },
  { icon: ClipboardCheck, t: 'We review and publish', d: 'Our team checks it and puts it live, usually within hours.' },
]

const FAQ = [
  { q: 'Who can list a property?', a: 'Owners, builders and agents with a Prabha Landmarks account. Sign in with your mobile number, choose a plan and add your property from My account → My listings.' },
  { q: 'How soon does my listing go live?', a: 'Every listing is checked by our team for genuine details and good photos. Most are live within a few hours on working days.' },
  { q: 'Do I pay before or after adding my property?', a: 'Either. Buy a plan here first, or start adding your property right away (details and photos) and choose a plan at the last step. Nothing is charged until you pay in the Razorpay window.' },
  { q: 'What happens when my plan ends?', a: 'Your listings are taken off the website but kept safe. Renew any time and they go back online straight away. Renewing early adds the new time after your current plan.' },
  { q: 'Can I edit or remove my listing?', a: 'Yes. Edit details and photos any time (changes are reviewed before they show), mark it sold or rented out, or delete it.' },
  { q: 'How do I pay? Is it safe?', a: 'Payments are handled by Razorpay, a RBI-licensed payment gateway. We never see or store your card or UPI details. You get a receipt by email.' },
  { q: 'Can I get a refund?', a: 'Plans start as soon as payment is confirmed. See our cancellation and refund policy for details, or call us and we will help.' },
]

export default function Pricing() {
  usePageMeta('List your property: plans for owners', 'Sell or rent out your plot, home or office in Hyderabad. Bronze, Silver and Gold plans for property owners, builders and agents.')
  const { data, isLoading } = usePlans()
  const { data: meta } = useMeta()
  const { user } = useAuth()
  const mine = useQuery({ queryKey: ['me', 'subscription'], queryFn: () => api<MySubscription>('/api/me/subscription'), enabled: !!user })
  const { buy, busy, paid, clearPaid } = useCheckout()
  const [noPay, setNoPay] = useState<Plan | null>(null)
  const nav = useNavigate()
  const plans = data?.plans ?? []
  const current = mine.data?.active
  const phone = meta?.contact?.contact_phone

  const choose = (p: Plan) => (data?.paymentsReady ? buy(p) : setNoPay(p))

  return (
    <div>
      {/* hero */}
      <section className="relative overflow-hidden bg-ink-950 pb-40 pt-32 text-white sm:pt-40">
        <div className="pointer-events-none absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full border border-gold-500/20" />
        <div className="pointer-events-none absolute -right-10 -top-10 h-72 w-72 rounded-full border border-gold-500/15" />
        <div className="pointer-events-none absolute -left-40 bottom-0 h-96 w-96 rounded-full bg-gold-500/10 blur-3xl" />
        <div className="container-x relative text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-gold-200 ring-1 ring-white/15">
            <Crown className="h-3.5 w-3.5" /> For property owners
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-[36px] font-medium leading-[1.08] sm:text-[56px]">
            List your property. <em className="not-italic text-gold-400">Reach serious buyers.</em>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-white/70 sm:text-lg">
            Sell or rent out your plot, home or office on Hyderabad's trusted property platform. Simple plans, secure payment, live in hours.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-white/70">
            <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-gold-400" /> Secure payments by Razorpay</span>
            <span className="flex items-center gap-2"><Wallet className="h-4 w-4 text-gold-400" /> UPI · Cards · Net banking</span>
            <span className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-gold-400" /> Every listing reviewed</span>
          </div>
          <Link to="/account/listings/new" className="mt-7 inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10">
            <Camera className="h-4 w-4 text-gold-400" /> Or add your property first, and pay at the last step
          </Link>
        </div>
      </section>

      {/* plans */}
      <section className="container-x relative -mt-28">
        {current && (
          <div className="mx-auto mb-6 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm text-emerald-900 shadow-card">
            <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> Your <b>{current.planName}</b> plan is active until {formatDate(current.endsAt)}. Renewing the same plan adds time; a bigger plan starts right away.</span>
            <Link to="/account?tab=listings" className="font-semibold underline">My listings</Link>
          </div>
        )}
        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-[520px] rounded-[28px]" />)}</div>
        ) : !plans.length ? (
          <div className="mx-auto max-w-lg rounded-3xl bg-white p-10 text-center shadow-lift">
            <p className="text-lg font-semibold">Plans are coming soon</p>
            <p className="mt-2 text-sm text-muted">Meanwhile, tell us about your property and our team will list it for you.</p>
            <Link to="/contact?topic=list" className="btn-primary mt-6">Talk to us</Link>
          </div>
        ) : (
          <div className={cn('mx-auto grid items-stretch gap-6', plans.length === 1 ? 'max-w-md' : plans.length === 2 ? 'max-w-3xl md:grid-cols-2' : plans.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2 xl:grid-cols-4')}>
            {plans.map((p) => (
              <PlanCard key={p.id} plan={p} current={current?.planId === p.id} busy={busy === p.id} disabled={busy !== null} onChoose={() => choose(p)} />
            ))}
          </div>
        )}
        <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-muted">
          <Lock className="h-3.5 w-3.5" /> Prices include all taxes. Payment is processed securely by Razorpay; we never store card details.
        </p>
      </section>

      {/* how it works */}
      <section className="container-x pt-20">
        <p className="eyebrow text-center">How it works</p>
        <h2 className="mt-3 text-center text-[28px] font-medium sm:text-[36px]">Live on our website in four steps</h2>
        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.t} className="relative rounded-2xl border border-line bg-white p-6">
              <span className="absolute right-5 top-4 font-display text-4xl text-gold-200">{i + 1}</span>
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-ink-900 text-gold-400"><s.icon className="h-5 w-5" /></span>
              <p className="mt-4 font-semibold">{s.t}</p>
              <p className="mt-1 text-sm text-muted">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* faq */}
      <section className="container-x grid gap-10 pt-20 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <p className="eyebrow">Questions</p>
          <h2 className="mt-3 text-[28px] font-medium sm:text-[36px]">Good to know</h2>
          <p className="mt-3 text-sm text-muted">Still unsure which plan fits? Our team will help you choose.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {phone && <a href={`tel:${phone.replace(/\s/g, '')}`} className="btn-primary"><Phone className="h-4 w-4" /> {phone}</a>}
            <Link to="/contact?topic=list" className="btn-outline"><Headphones className="h-4 w-4" /> Request a call</Link>
          </div>
        </div>
        <div className="divide-y divide-line rounded-2xl border border-line bg-white">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                {f.q}
                <ChevronDown className="h-4 w-4 shrink-0 text-muted transition group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {f.a}{f.q.startsWith('Can I get a refund') && <> <Link to="/refunds" className="font-semibold text-ink-900 underline">Read the policy</Link>.</>}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* payment done */}
      {paid && (
        <Modal open onClose={clearPaid} size="sm">
          <div className="p-7 text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50"><CheckCircle2 className="h-9 w-9 text-emerald-600" /></span>
            <h2 className="mt-4 text-2xl font-medium">Payment successful</h2>
            <p className="mt-2 text-sm text-muted">
              Your <b>{paid.planName}</b> plan is active until <b>{formatDate(paid.endsAt)}</b>. You can list up to {paid.maxListings} propert{paid.maxListings === 1 ? 'y' : 'ies'}. A receipt is on its way to your email.
            </p>
            <button className="btn-gold mt-6 w-full justify-center" onClick={() => { clearPaid(); nav('/account/listings/new') }}>
              <Sparkles className="h-4 w-4" /> Add your property
            </button>
            <button className="btn-ghost mt-2 w-full justify-center" onClick={() => { clearPaid(); nav('/account?tab=listings') }}>Go to My listings</button>
          </div>
        </Modal>
      )}

      {/* gateway not set up yet */}
      {noPay && (
        <Modal open onClose={() => setNoPay(null)} size="sm" title={`${noPay.name} plan`}>
          <div className="p-6">
            <p className="text-sm text-muted">Online payment is being set up. Call us and we'll activate the <b>{noPay.name}</b> plan for you right away.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {phone && <a href={`tel:${phone.replace(/\s/g, '')}`} className="btn-primary"><Phone className="h-4 w-4" /> Call {phone}</a>}
              <Link to="/contact?topic=list" className="btn-outline" onClick={() => setNoPay(null)}>Request a call</Link>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

function PlanCard({ plan: p, current, busy, disabled, onChoose }: { plan: Plan; current: boolean; busy: boolean; disabled: boolean; onChoose: () => void }) {
  const t = TIER[p.tier]
  const hero = p.popular
  return (
    <article
      className={cn(
        'relative flex flex-col rounded-[28px] p-7 transition duration-300 hover:-translate-y-1 sm:p-8',
        hero ? 'bg-ink-900 text-white shadow-[0_30px_80px_-30px_rgba(8,18,42,.7)] ring-2 ring-gold-500 md:-mt-4 md:mb-4' : 'bg-white shadow-lift ring-1 ring-line',
      )}
    >
      {hero && (
        <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gold-500 px-4 py-1 text-xs font-bold uppercase tracking-wider text-ink-950 shadow">
          Most popular
        </span>
      )}
      <div className="flex items-center gap-3">
        <span className={cn('grid h-12 w-12 place-items-center rounded-full text-lg font-bold text-ink-950 shadow-[inset_0_-3px_6px_rgba(0,0,0,.18),inset_0_3px_6px_rgba(255,255,255,.5)]', t.medal)}>
          {p.name.charAt(0)}
        </span>
        <div>
          <h3 className="text-xl font-semibold">{p.name}</h3>
          {p.tagline && <p className={cn('text-sm', hero ? 'text-white/60' : 'text-muted')}>{p.tagline}</p>}
        </div>
      </div>

      <div className="mt-7 flex items-end gap-2">
        <span className="text-[44px] font-semibold leading-none tracking-tight">{rupees(p.priceRupees)}</span>
        <span className={cn('pb-1 text-sm', hero ? 'text-white/60' : 'text-muted')}>/ {durationLabel(p.durationDays)}</span>
      </div>
      <p className={cn('mt-2 text-xs', hero ? 'text-gold-200' : t.text)}>≈ {rupees(perMonth(p.priceRupees, p.durationDays))} a month</p>

      <div className={cn('mt-6 grid grid-cols-2 gap-2 rounded-2xl p-3 text-center text-sm', hero ? 'bg-white/[0.06]' : t.soft)}>
        <div><p className="text-xl font-semibold">{p.maxListings}</p><p className={cn('text-xs', hero ? 'text-white/60' : 'text-muted')}>listing{p.maxListings === 1 ? '' : 's'}</p></div>
        <div><p className="flex items-center justify-center gap-1 text-xl font-semibold"><CalendarClock className="h-4 w-4 opacity-60" />{p.durationDays}</p><p className={cn('text-xs', hero ? 'text-white/60' : 'text-muted')}>days live</p></div>
      </div>

      <ul className="mt-6 flex-1 space-y-3 text-sm">
        {p.features.map((f) => (
          <li key={f} className="flex gap-2.5">
            <CheckCircle2 className={cn('mt-0.5 h-4 w-4 shrink-0', hero ? 'text-gold-400' : 'text-emerald-600')} />
            <span className={hero ? 'text-white/85' : ''}>{f}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={onChoose}
        disabled={disabled}
        className={cn('mt-8 w-full justify-center py-3.5', hero ? 'btn-gold' : 'btn-primary')}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
        {busy ? 'Opening payment…' : current ? `Renew ${p.name}` : `Choose ${p.name}`}
      </button>
      {current && <p className={cn('mt-2 text-center text-xs font-semibold', hero ? 'text-gold-200' : 'text-emerald-700')}>Your current plan</p>}
    </article>
  )
}

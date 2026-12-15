/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Loader2, Lock, Phone, ShieldCheck, Wallet } from 'lucide-react'
import { useMeta, usePlans } from '../lib/queries'
import { useCheckout } from '../lib/checkout'
import { durationLabel, rupees, TIER } from '../lib/plans'
import { cn } from '../lib/format'
import type { Subscription } from '../lib/types'
import { Modal } from './ui'

/**
 * Choose and pay for a plan without leaving the page (used at the last step of an owner's listing).
 * minListings hides plans too small for what the owner needs.
 */
export function PlanPicker({ title, sub, minListings = 1, onClose, onPaid }: {
  title: string
  sub: string
  minListings?: number
  onClose: () => void
  onPaid: (s: Subscription) => void
}) {
  const { data, isLoading } = usePlans()
  const { data: meta } = useMeta()
  const plans = (data?.plans ?? []).filter((p) => p.maxListings >= minListings)
  const [pick, setPick] = useState<number | null>(null)
  const { buy, busy } = useCheckout(onPaid)
  const phone = meta?.contact?.contact_phone

  // start on the popular plan (or the first one that fits)
  useEffect(() => {
    if (pick === null && plans.length) setPick((plans.find((p) => p.popular) ?? plans[0]).id)
  }, [plans, pick])

  const chosen = plans.find((p) => p.id === pick)

  return (
    <Modal open onClose={busy ? () => {} : onClose} size="lg" title={title}>
      <div className="p-5 sm:p-7">
        <p className="text-sm text-muted">{sub}</p>

        {isLoading ? (
          <div className="mt-5 grid gap-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-20 rounded-2xl" />)}</div>
        ) : !plans.length ? (
          <p className="mt-5 rounded-xl bg-sand p-4 text-sm">No plan fits right now. Please call us and we'll help.</p>
        ) : (
          <div className="mt-5 grid gap-3" role="radiogroup" aria-label="Plans">
            {plans.map((p) => {
              const on = p.id === pick
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setPick(p.id)}
                  className={cn(
                    'relative flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition',
                    on ? 'border-ink-900 bg-ivory shadow-card' : 'border-line hover:border-ink-200',
                  )}
                >
                  <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full text-base font-bold text-ink-950 shadow-[inset_0_-3px_6px_rgba(0,0,0,.18),inset_0_3px_6px_rgba(255,255,255,.5)]', TIER[p.tier].medal)}>
                    {p.name.charAt(0)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{p.name}</span>
                      {p.popular && <span className="rounded-full bg-gold-500 px-2 py-0.5 text-[10px] font-bold uppercase text-ink-950">Most popular</span>}
                    </span>
                    <span className="block text-xs text-muted">
                      {p.maxListings} listing{p.maxListings === 1 ? '' : 's'} · live for {durationLabel(p.durationDays)}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-lg font-semibold">{rupees(p.priceRupees)}</span>
                  </span>
                  <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-full border-2', on ? 'border-ink-900 bg-ink-900' : 'border-line')}>
                    {on && <span className="h-2 w-2 rounded-full bg-white" />}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {chosen && chosen.features.length > 0 && (
          <ul className="mt-4 grid gap-1.5 text-sm sm:grid-cols-2">
            {chosen.features.slice(0, 4).map((f) => (
              <li key={f} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{f}</li>
            ))}
          </ul>
        )}

        {data && !data.paymentsReady ? (
          <div className="mt-6 rounded-xl bg-sand p-4 text-sm">
            Online payment is being set up. Call us and we'll activate your plan right away.
            {phone && <a href={`tel:${phone.replace(/\s/g, '')}`} className="btn-primary mt-3 w-full justify-center"><Phone className="h-4 w-4" /> Call {phone}</a>}
          </div>
        ) : (
          <>
            <button
              type="button"
              className="btn-gold mt-6 w-full justify-center py-3.5 text-base"
              disabled={!chosen || busy !== null}
              onClick={() => chosen && buy(chosen)}
            >
              {busy !== null ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              {busy !== null ? 'Waiting for payment…' : chosen ? `Pay ${rupees(chosen.priceRupees)} securely` : 'Choose a plan'}
            </button>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted">
              <span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" /> Secured by Razorpay</span>
              <span className="flex items-center gap-1"><Wallet className="h-3.5 w-3.5" /> UPI · Cards · Net banking</span>
              <Link to="/pricing" target="_blank" className="underline">Compare plans</Link>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}

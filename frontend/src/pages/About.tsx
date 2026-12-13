/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Building2, Handshake, KeyRound, Scale, Target } from 'lucide-react'
import { SmartImage } from '../components/ui'
import { useMeta } from '../lib/queries'
import { usePageMeta } from '../lib/seo'

export default function About() {
  usePageMeta('About us', 'Prabha Landmarks is a Hyderabad property management company. Prabha Sales and Prabha Rentals help families and businesses buy, sell and rent verified properties.')
  const { data: meta } = useMeta()
  const s = meta?.stats
  return (
    <>
      <section className="relative isolate overflow-hidden bg-ink-950 pb-16 pt-32 text-white sm:pb-24 sm:pt-40">
        <img src="/images/apartment-night.webp" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-30" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink-950 to-ink-950/50" />
        <div className="container-x max-w-4xl">
          <p className="eyebrow">About Prabha Landmarks</p>
          <h1 className="mt-4 text-4xl font-medium leading-[1.08] sm:text-6xl">
            Building trust, one <span className="italic text-gold-400">landmark</span> at a time
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-white/75">
            Prabha Landmarks is a property management company in Hyderabad. Through two focused divisions, Prabha Sales
            and Prabha Rentals, we help people buy, sell and rent property with clarity, verified documentation and
            personal guidance.
          </p>
        </div>
      </section>

      <section className="container-x grid gap-6 py-16 sm:grid-cols-2 sm:py-24 lg:grid-cols-4">
        {[
          { v: s ? s.sales : '—', l: 'Properties for sale' },
          { v: s ? s.rentals : '—', l: 'Properties for rent' },
          { v: s?.locations.length ?? '—', l: 'Localities covered' },
          { v: '100%', l: 'Listings verified' },
        ].map((x) => (
          <div key={x.l} className="rounded-2xl border border-line bg-white p-7">
            <p className="font-display text-5xl text-ink-900">{x.v}</p>
            <p className="mt-2 text-sm font-semibold text-muted">{x.l}</p>
          </div>
        ))}
      </section>

      <section className="container-x grid items-center gap-12 pb-16 lg:grid-cols-2">
        <div>
          <p className="eyebrow">Two divisions, one standard</p>
          <h2 className="mt-3 text-3xl font-medium sm:text-[42px] sm:leading-[1.1]">Specialists for every property journey</h2>
          <div className="mt-8 space-y-6">
            <div className="flex gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-ink-900 text-gold-400">
                <Building2 className="h-6 w-6" />
              </span>
              <div>
                <h3 className="font-sans text-lg font-semibold">Prabha Sales</h3>
                <p className="mt-1 text-muted">
                  Apartments, villas, HMDA / DTCP / RERA approved open plots, agricultural lands, shops and office
                  spaces. We verify titles and approvals before any listing goes live.
                </p>
              </div>
            </div>
            <div className="flex gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gold-500 text-ink-950">
                <KeyRound className="h-6 w-6" />
              </span>
              <div>
                <h3 className="font-sans text-lg font-semibold">Prabha Rentals</h3>
                <p className="mt-1 text-muted">
                  Flats, independent houses, villas and commercial spaces for rent. Clear rent, deposit and maintenance
                  terms, with our team coordinating between owners and tenants.
                </p>
              </div>
            </div>
          </div>
        </div>
        <SmartImage src="/images/villa-pool.webp" alt="Premium villa" className="aspect-[4/3] w-full rounded-3xl object-cover" />
      </section>

      <section className="bg-sand/60">
        <div className="container-x py-16 sm:py-24">
          <p className="eyebrow">Our values</p>
          <h2 className="mt-3 text-3xl font-medium sm:text-[42px]">What we stand for</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: BadgeCheck, t: 'Verification first', b: 'Approvals, titles and documents are checked before a listing is published.' },
              { icon: Scale, t: 'Fair & transparent', b: 'Honest pricing and clear terms. What you see is what you pay.' },
              { icon: Handshake, t: 'Personal guidance', b: 'A dedicated advisor from first call to registration or move-in.' },
              { icon: Target, t: 'Privacy by design', b: 'Owner and customer details are shared only with consent.' },
            ].map((v) => (
              <div key={v.t} className="rounded-2xl border border-line bg-white p-7">
                <v.icon className="h-7 w-7 text-gold-600" />
                <h3 className="mt-4 font-sans text-lg font-semibold">{v.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{v.b}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap gap-3">
            <Link to="/sales" className="btn-primary">
              Explore Sales <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/rentals" className="btn-outline">
              Explore Rentals
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

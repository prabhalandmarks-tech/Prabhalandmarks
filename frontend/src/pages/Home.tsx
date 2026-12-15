/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  FileSearch,
  Handshake,
  Lock,
  MapPin,
  Quote,
  Search,
  Star,
  CalendarCheck,
  Phone,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Building2,
  KeyRound,
} from 'lucide-react'
import { HeroSearch } from '../components/HeroSearch'
import { Reveal } from '../components/Reveal'
import { PropertyCard, PropertyCardSkeleton } from '../components/PropertyCard'
import { SmartImage } from '../components/ui'
import { RecentDeals } from '../components/RecentDeals'
import { OffersTicker, OffersUpdates } from '../components/OffersUpdates'
import { useMeta, useProperties, useReviews } from '../lib/queries'
import { img } from '../lib/format'
import type { Division } from '../lib/types'
import { usePageMeta } from '../lib/seo'

const U = (id: string, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`

const CATEGORIES = [
  { label: 'Apartments', sub: 'Gated communities', to: '/sales?category=RESIDENTIAL&types=APARTMENT', image: '/images/apartment-night.webp' },
  { label: 'Villas', sub: 'Luxury independent living', to: '/sales?category=RESIDENTIAL&types=VILLA', image: '/images/villa-pool.webp' },
  { label: 'Open Plots', sub: 'HMDA · DTCP · RERA', to: '/sales?category=RESIDENTIAL&types=OPEN_PLOT', image: '/images/open-plots.webp' },
  { label: 'Flats for Rent', sub: 'Ready to move in', to: '/rentals?category=RESIDENTIAL&types=FLAT', image: '/images/apartment-complex.webp' },
  { label: 'Retail Shops', sub: 'High-street frontage', to: '/sales?category=COMMERCIAL&types=SHOP', image: '/images/retail-shops.webp' },
  { label: 'Office Spaces', sub: 'Plug & play and bare shell', to: '/rentals?category=COMMERCIAL&types=OFFICE_SPACE', image: '/images/office-space.webp' },
]

const WHY = [
  { icon: BadgeCheck, title: 'Verified approvals', body: 'Every listing is checked for HMDA, DTCP, GHMC or RERA approvals before it goes live.' },
  { icon: FileSearch, title: 'Transparent pricing', body: 'Clear prices, deposits and charges upfront. No hidden brokerage surprises.' },
  { icon: Handshake, title: 'End-to-end assistance', body: 'Site visits, negotiation, documentation and registration handled by one team.' },
  { icon: Lock, title: 'Owner privacy protected', body: 'Owner contact details stay private. Our advisors coordinate every conversation.' },
]

const TESTIMONIALS = [
  {
    name: 'Srinivas Reddy',
    role: 'Bought a villa in Tellapur',
    body: 'Prabha checked every document before we even visited. The registration day was the smoothest part of the whole process.',
  },
  {
    name: 'Ananya Sharma',
    role: 'Rented a 3 BHK in Gachibowli',
    body: 'I shortlisted three homes on my phone over the weekend and moved in within ten days. The team handled the owner for us.',
  },
  {
    name: 'Rahul Varma',
    role: 'Leased an office in Hitech City',
    body: 'We needed 80 seats in two weeks. They found a plug-and-play floor and negotiated a lock-in that suited our growth.',
  },
]

/**
 * "What our customers say": real reviews from the admin panel (reviews for the selected tab first),
 * with the average rating. Shows the sample stories until the first real review is added.
 */
function CustomerStories({ division }: { division: Division }) {
  const { data } = useReviews()
  const real = data?.items ?? []
  const stories = real.length
    ? [...real].sort((a, b) => Number(b.division === division) - Number(a.division === division)).slice(0, 6)
        .map((r) => ({ key: String(r.id), name: r.customerName, role: r.dealLabel ?? '', body: r.body, rating: r.rating }))
    : TESTIMONIALS.map((t) => ({ key: t.name, ...t, rating: 5 }))

  return (
    <div className="bg-sand/60">
      <Section eyebrow="Satisfied customers" title="What our customers say">
        {real.length > 0 && (
          <div className="-mt-4 mb-8 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-4xl font-semibold text-ink-900">{data!.average.toFixed(1)}</span>
            <span>
              <span className="flex gap-0.5 text-gold-500">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={`h-4 w-4 ${i < Math.round(data!.average) ? 'fill-current' : 'text-line'}`} />
                ))}
              </span>
              <span className="text-sm text-muted">from {data!.total} verified {data!.total === 1 ? 'review' : 'reviews'}</span>
            </span>
          </div>
        )}
        <div className="grid gap-5 md:grid-cols-3">
          {stories.map((t, i) => (
            <figure key={t.key} className="flex animate-fade-up flex-col rounded-2xl border border-line bg-white p-7 transition duration-300 hover:-translate-y-1 hover:shadow-lift" style={{ animationDelay: `${Math.min(i, 5) * 80}ms` }}>
              <Quote className="h-8 w-8 text-gold-400" />
              <div className="mt-3 flex gap-0.5 text-gold-500">
                {Array.from({ length: 5 }).map((_, j) => (
                  <Star key={j} className={`h-4 w-4 ${j < t.rating ? 'fill-current' : 'text-line'}`} />
                ))}
              </div>
              <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed text-ink-800">{t.body}</blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-line pt-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink-900 font-semibold text-gold-400">
                  {t.name.charAt(0)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{t.name}</span>
                  <span className="block text-xs text-muted">{t.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </Section>
    </div>
  )
}

/** The division name as a bold brand mark: navy icon tile, "Prabha" + gold division word, tagline. */
function DivisionMark({ division }: { division: Division }) {
  const sales = division === 'SALES'
  const Icon = sales ? Building2 : KeyRound
  return (
    <div className="inline-flex items-center gap-3.5">
      <span
        className={`grid h-12 w-12 place-items-center rounded-2xl shadow-card ring-1 ring-black/5 sm:h-14 sm:w-14 ${
          sales ? 'bg-ink-900 text-gold-400' : 'bg-gold-500 text-ink-950'
        }`}
      >
        <Icon className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2} />
      </span>
      <span className="leading-none">
        <span className="block font-display text-[22px] font-semibold uppercase tracking-[0.08em] text-ink-900 sm:text-[26px]">
          Prabha <span className="text-gold-600">{sales ? 'Sales' : 'Rentals'}</span>
        </span>
        <span className="mt-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.24em] text-muted sm:text-xs">
          <span className="h-px w-6 bg-gold-500" />
          {sales ? 'Homes · Plots · Commercial' : 'Homes · Offices · Shops'}
        </span>
      </span>
    </div>
  )
}

function Section({
  eyebrow,
  division,
  title,
  action,
  children,
  className = '',
}: {
  eyebrow?: string
  division?: Division
  title: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <Reveal as="section" className={`container-x py-14 sm:py-20 ${className}`}>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:mb-10 sm:flex-row sm:items-end">
        <div>
          {division ? <DivisionMark division={division} /> : <p className="eyebrow">{eyebrow}</p>}
          <h2 className={`${division ? 'mt-5' : 'mt-3'} text-3xl font-medium sm:text-[40px] sm:leading-[1.1]`}>{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </Reveal>
  )
}

function FeaturedRail({ division }: { division: Division }) {
  // newest uploads first, so a listing the team just published is the first thing visitors see
  const { data, isLoading } = useProperties({ division, sort: 'latest', size: 10 })
  const items = data?.content ?? []
  const rail = useRef<HTMLDivElement>(null)
  const scroll = (dir: 1 | -1) => rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.85, behavior: 'smooth' })

  return (
    <div className="relative">
      <div ref={rail} className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-3 no-scrollbar sm:-mx-6 sm:gap-6 sm:px-6 lg:mx-0 lg:px-0">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="w-[82%] shrink-0 snap-start sm:w-[46%] lg:w-[calc(25%-18px)]">
                <PropertyCardSkeleton />
              </div>
            ))
          : items.map((p, i) => (
              <div key={p.id} className="w-[82%] shrink-0 snap-start animate-fade-up sm:w-[46%] lg:w-[calc(25%-18px)]" style={{ animationDelay: `${Math.min(i, 4) * 70}ms` }}>
                <PropertyCard p={p} className="h-full" />
              </div>
            ))}
      </div>
      {items.length > 4 && (
        <>
          <button onClick={() => scroll(-1)} aria-label="Previous properties" className="absolute -left-5 top-[38%] hidden h-11 w-11 place-items-center rounded-full border border-line bg-white text-ink-900 shadow-card transition hover:border-ink-900 lg:grid">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button onClick={() => scroll(1)} aria-label="More properties" className="absolute -right-5 top-[38%] hidden h-11 w-11 place-items-center rounded-full border border-line bg-white text-ink-900 shadow-card transition hover:border-ink-900 lg:grid">
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}
    </div>
  )
}

/** One-tap searches under the hero, matching the Buy / Rent tab. Localities come from live listings. */
function QuickSearches({ locations, division }: { locations: { locality: string }[]; division: Division }) {
  const near = locations.slice(0, 3)
  const chips =
    division === 'SALES'
      ? [
          { l: 'Ready to move', to: '/sales?category=RESIDENTIAL&constructionStatus=READY_TO_MOVE' },
          { l: '3 BHK homes', to: '/sales?category=RESIDENTIAL&bedrooms=3' },
          { l: 'Plots under ₹50 L', to: '/sales?category=RESIDENTIAL&types=OPEN_PLOT&maxPrice=5000000' },
          { l: 'Villas', to: '/sales?category=RESIDENTIAL&types=VILLA' },
          { l: 'Commercial for sale', to: '/sales?category=COMMERCIAL' },
          ...near.map((x) => ({ l: `Buy in ${x.locality}`, to: `/sales?location=${encodeURIComponent(x.locality)}` })),
        ]
      : [
          { l: '2 BHK for rent', to: '/rentals?category=RESIDENTIAL&bedrooms=2' },
          { l: 'Fully furnished', to: '/rentals?category=RESIDENTIAL&furnishing=FULLY_FURNISHED' },
          { l: 'Under ₹25,000/month', to: '/rentals?category=RESIDENTIAL&maxPrice=25000' },
          { l: 'Offices for rent', to: '/rentals?category=COMMERCIAL&types=OFFICE_SPACE' },
          { l: 'Shops for rent', to: '/rentals?category=COMMERCIAL&types=SHOP' },
          ...near.map((x) => ({ l: `Rent in ${x.locality}`, to: `/rentals?location=${encodeURIComponent(x.locality)}` })),
        ]
  return (
    <div key={division} className="mt-4 flex max-w-[860px] animate-fade-up gap-2 overflow-x-auto pb-1 no-scrollbar">
      <span className="hidden shrink-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/60 sm:flex">
        <Sparkles className="h-3.5 w-3.5 text-gold-400" /> {division === 'SALES' ? 'Popular to buy' : 'Popular to rent'}
      </span>
      {chips.map((c) => (
        <Link key={c.to} to={c.to} className="shrink-0 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur transition hover:border-gold-400 hover:bg-white/20 hover:text-white">
          {c.l}
        </Link>
      ))}
    </div>
  )
}

const FEATURED: { division: Division; title: string; to: string; cta: string }[] = [
  { division: 'SALES', title: 'Latest properties for sale', to: '/sales', cta: 'View all for sale' },
  { division: 'RENTALS', title: 'Latest homes & offices for rent', to: '/rentals', cta: 'View all rentals' },
]

export default function Home() {
  usePageMeta('')
  const { data: meta } = useMeta()
  const stats = meta?.stats
  const locations = meta?.stats.locations ?? []
  const whatsapp = meta?.contact?.whatsapp_number?.replace(/\D/g, '')
  const phone = meta?.contact?.contact_phone
  const [heroDivision, setHeroDivision] = useState<Division>('SALES')

  return (
    <>
      {/* ------------------------------------------------------------ HERO */}
      <section className="relative isolate flex items-end overflow-hidden bg-ink-950 pb-10 pt-28 sm:min-h-[600px] sm:items-center sm:pb-14 sm:pt-32 lg:min-h-[640px]">
        <img
          src="/images/villa-pool.webp"
          alt=""
          fetchPriority="high"
          className="absolute inset-0 -z-10 h-full w-full scale-105 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink-950/70 via-ink-950/35 to-ink-950/85" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink-950/70 via-transparent to-transparent" />

        <div className="container-x">
          <div className="max-w-3xl animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-white backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-gold-400" /> Hyderabad's trusted property partner
            </p>
            <h1 className="mt-5 text-[32px] font-medium leading-[1.1] text-white sm:text-[44px] lg:text-[52px]">
              Find your perfect property with{' '}
              <span className="italic text-gold-400">Prabha Landmarks</span>
            </h1>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-white/75 sm:text-base">
              Discover exceptional homes, plots and commercial spaces to buy, sell and rent with complete confidence.
            </p>
          </div>
          <div className="mt-7 animate-fade-up [animation-delay:120ms]">
            <HeroSearch division={heroDivision} onDivisionChange={setHeroDivision} />
            <QuickSearches locations={locations} division={heroDivision} />
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-white/75">
            <span className="flex items-center gap-2">
              <BadgeCheck className="h-4 w-4 text-gold-400" /> HMDA · DTCP · RERA verified
            </span>
            {stats && (
              <>
                <span>
                  <b className="font-semibold text-white">{stats.sales}+</b> homes & plots for sale
                </span>
                <span>
                  <b className="font-semibold text-white">{stats.rentals}+</b> rentals
                </span>
              </>
            )}
          </div>
        </div>
      </section>

      {/* --------------------------------------------------- OFFERS TICKER */}
      <OffersTicker />

      {/* ------------------------- TRACK RECORD (recently sold / rented out) */}
      <RecentDeals division={heroDivision} />

      {/* ------------------------------------------------- OFFERS & UPDATES */}
      <OffersUpdates />

      {/* ------------------------------------- FEATURED (selected tab first) */}
      {(heroDivision === 'SALES' ? FEATURED : [...FEATURED].reverse()).map((f, i) => (
        <Section
          key={f.division}
          division={f.division}
          title={f.title}
          className={i === 0 ? '' : '!pt-0'}
          action={
            <Link to={f.to} className="btn-outline btn-sm self-start sm:self-auto">
              {f.cta} <ArrowRight className="h-4 w-4" />
            </Link>
          }
        >
          <FeaturedRail division={f.division} />
        </Section>
      ))}

      {/* ------------------------------------------------------- DIVISIONS */}
      <Reveal as="section" className="container-x pb-14 sm:pb-20">
        <div className="grid gap-5 md:grid-cols-2">
          {[
            {
              n: '01',
              name: 'Prabha Sales',
              title: 'Buy & sell with confidence',
              body: 'Apartments, villas, approved open plots, lands and commercial properties.',
              to: '/sales',
              cta: 'Explore Sales',
              image: '/images/apartment-night.webp',
            },
            {
              n: '02',
              name: 'Prabha Rentals',
              title: 'Find your rental home',
              body: 'Flats, independent houses, villas, office spaces and retail shops.',
              to: '/rentals',
              cta: 'Explore Rentals',
              image: '/images/apartment-complex.webp',
            },
          ].map((d) => (
            <Link
              key={d.n}
              to={d.to}
              className="group relative isolate flex min-h-[360px] flex-col justify-end overflow-hidden rounded-3xl p-7 text-white sm:min-h-[440px] sm:p-10"
            >
              <SmartImage src={d.image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover transition duration-[1.2s] group-hover:scale-105" />
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950/90 via-ink-950/40 to-transparent" />
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-400">
                {d.n} — {d.name}
              </p>
              <h3 className="mt-3 text-3xl font-medium sm:text-[40px]">{d.title}</h3>
              <p className="mt-3 max-w-md text-white/75">{d.body}</p>
              <span className="btn-gold mt-6 self-start">
                {d.cta} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </Reveal>

      {/* ------------------------------------------------------- CATEGORIES */}
      <div className="bg-sand/60">
        <Section eyebrow="Browse by category" title="Residential & commercial, curated">
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
            {CATEGORIES.map((c) => (
              <Link
                key={c.label}
                to={c.to}
                className="group relative isolate flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-2xl p-4 text-white sm:aspect-[16/10] sm:p-6"
              >
                <SmartImage src={img(c.image, 900)} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950/85 via-ink-950/20 to-transparent" />
                <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/15 backdrop-blur transition group-hover:bg-gold-500 group-hover:text-ink-950 sm:right-5 sm:top-5">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
                <h3 className="text-lg font-medium sm:text-2xl">{c.label}</h3>
                <p className="text-xs text-white/70 sm:text-sm">{c.sub}</p>
              </Link>
            ))}
          </div>
        </Section>
      </div>

      {/* -------------------------------------------------------- LOCATIONS */}
      {locations.length > 0 && (
        <Section eyebrow="Popular locations" title="Explore Hyderabad's most sought-after addresses" className="!pt-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {locations.slice(0, 8).map((l) => (
              <Link
                key={l.locality}
                to={`/sales?location=${encodeURIComponent(l.locality)}`}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4 transition hover:border-ink-700 hover:shadow-card sm:p-5"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-100 text-gold-700 transition group-hover:bg-ink-900 group-hover:text-gold-400">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block break-words font-semibold leading-tight [overflow-wrap:anywhere]">{l.locality}</span>
                    <span className="text-xs text-muted">
                      {l.count} {l.count === 1 ? 'property' : 'properties'}
                    </span>
                  </span>
                </span>
                <ArrowRight className="hidden h-4 w-4 text-muted transition group-hover:translate-x-1 group-hover:text-ink-900 sm:block" />
              </Link>
            ))}
          </div>
        </Section>
      )}

      {/* ---------------------------------------------------------- WHY US */}
      <Reveal as="section" className="bg-ink-950 text-white">
        <div className="container-x grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-2">
          <div className="relative">
            <SmartImage src={img(U('1600607687939-ce8a6c25118c'), 1100)} alt="Premium interior" className="aspect-[4/5] w-full rounded-3xl object-cover sm:aspect-[5/4] lg:aspect-[4/5]" />
            <div className="absolute -bottom-6 left-6 right-6 grid grid-cols-3 divide-x divide-line rounded-2xl bg-white p-5 text-center text-ink-900 shadow-lift sm:left-auto sm:right-[-24px] sm:w-[360px]">
              <div>
                <p className="font-display text-3xl">{stats ? stats.sales + stats.rentals : '—'}</p>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Listings</p>
              </div>
              <div>
                <p className="font-display text-3xl">{locations.length || '—'}</p>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Localities</p>
              </div>
              <div>
                <p className="font-display text-3xl">100%</p>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Verified</p>
              </div>
            </div>
          </div>
          <div className="pt-8 lg:pt-0">
            <p className="eyebrow">Why Prabha Landmarks</p>
            <h2 className="mt-3 text-3xl font-medium sm:text-[44px] sm:leading-[1.1]">
              A property partner that does the hard work for you
            </h2>
            <div className="mt-10 grid gap-8 sm:grid-cols-2">
              {WHY.map((w) => (
                <div key={w.title}>
                  <span className="grid h-12 w-12 place-items-center rounded-xl border border-gold-500/30 bg-gold-500/10 text-gold-400">
                    <w.icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 font-sans text-lg font-semibold">{w.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/65">{w.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Reveal>

      {/* ---------------------------------------------------- HOW IT WORKS */}
      <Section eyebrow="How it works" title="From search to keys in three steps">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { icon: Search, t: 'Search & shortlist', b: 'Filter verified listings by location, budget and type. Save favourites to your account.' },
            { icon: CalendarCheck, t: 'Show interest & visit', b: 'Tap "I\'m Interested". An advisor calls you to schedule site visits at your convenience.' },
            { icon: Handshake, t: 'Close with confidence', b: 'We handle negotiation, agreements, documentation and registration end to end.' },
          ].map((s, i) => (
            <div key={s.t} className="relative rounded-2xl border border-line bg-white p-7">
              <span className="absolute right-6 top-5 font-display text-6xl text-sand">{String(i + 1).padStart(2, '0')}</span>
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-ink-900 text-gold-400">
                <s.icon className="h-6 w-6" />
              </span>
              <h3 className="mt-5 font-sans text-lg font-semibold">{s.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.b}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* ---------------------------------------------------- TESTIMONIALS */}
      <CustomerStories division={heroDivision} />

      {/* ------------------------------------------------------------- CTA */}
      <Reveal as="section" className="container-x pt-16 sm:pt-24">
        <div className="relative isolate overflow-hidden rounded-3xl bg-ink-900 px-6 py-12 text-white sm:px-14 sm:py-16">
          <SmartImage src="/images/office-space.webp" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-20" />
          <div className="absolute -right-24 -top-24 -z-10 h-72 w-72 rounded-full bg-gold-500/25 blur-3xl" />
          <div className="grid items-center gap-8 lg:grid-cols-[1.5fr_1fr]">
            <div>
              <p className="eyebrow">Own a property?</p>
              <h2 className="mt-3 text-3xl font-medium sm:text-[42px] sm:leading-[1.1]">
                Sell or rent it out with Prabha's advisory team
              </h2>
              <p className="mt-3 max-w-xl text-white/70">
                Share your property details with us. Our team verifies documents, photographs the property and lists it
                for serious buyers and tenants.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Link to="/pricing" className="btn-gold py-3.5">
                List your property <ArrowRight className="h-4 w-4" />
              </Link>
              {whatsapp ? (
                <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn-light py-3.5">
                  Chat on WhatsApp
                </a>
              ) : (
                phone && (
                  <a href={`tel:${phone.replace(/\s/g, '')}`} className="btn-light py-3.5">
                    <Phone className="h-4 w-4" /> {phone}
                  </a>
                )
              )}
            </div>
          </div>
        </div>
      </Reveal>
    </>
  )
}

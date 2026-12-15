/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { Link } from 'react-router-dom'
import { Mail, MapPin, Phone, Clock } from 'lucide-react'
import { Logo } from './Logo'
import { useMeta } from '../lib/queries'

export function Footer() {
  const { data: meta } = useMeta()
  const c = meta?.contact ?? {}
  const year = new Date().getFullYear()
  const locs = meta?.stats.locations.slice(0, 6) ?? []

  return (
    <footer className="relative mt-24 overflow-hidden bg-ink-950 text-white/75">
      <div className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-gold-500/10 blur-3xl" />
      {SOCIAL.some((x) => c[x.k]) && (
        <div className="relative border-b border-white/10">
          <div className="container-x flex flex-col items-center gap-4 py-7 text-center md:flex-row md:justify-between md:text-left">
            <div>
              <p className="font-display text-xl text-white sm:text-2xl">Follow Prabha Landmarks</p>
              <p className="mt-1 text-sm text-white/55">New launches, site visits and property tours, first on our channels.</p>
            </div>
            <SocialLinks c={c} className="justify-center" />
          </div>
        </div>
      )}
      <div className="container-x relative grid gap-12 py-14 sm:py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo variant="light" className="h-11" />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/60">
            Prabha Landmarks is a property management company helping families and businesses buy, sell and rent
            verified properties across Hyderabad with complete transparency.
          </p>
          <div className="mt-6 flex gap-3 text-xs">
            {['HMDA', 'DTCP', 'RERA'].map((a) => (
              <span key={a} className="rounded-md border border-white/15 px-2.5 py-1 font-bold tracking-widest text-gold-400">
                {a}
              </span>
            ))}
          </div>
          {c.rera_number && <p className="mt-4 text-xs text-white/50">RERA Reg. No. {c.rera_number}</p>}
        </div>

        <div>
          <h4 className="font-sans text-xs font-bold uppercase tracking-[0.2em] text-gold-400">Prabha Sales</h4>
          <ul className="mt-5 space-y-2.5 text-sm">
            <li><Link className="hover:text-white" to="/sales?category=RESIDENTIAL&types=APARTMENT">Apartments</Link></li>
            <li><Link className="hover:text-white" to="/sales?category=RESIDENTIAL&types=VILLA">Villas</Link></li>
            <li><Link className="hover:text-white" to="/sales?category=RESIDENTIAL&types=OPEN_PLOT">Open Plots</Link></li>
            <li><Link className="hover:text-white" to="/sales?category=RESIDENTIAL&types=AGRICULTURAL_LAND">Lands</Link></li>
            <li><Link className="hover:text-white" to="/sales?category=COMMERCIAL">Commercial</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-sans text-xs font-bold uppercase tracking-[0.2em] text-gold-400">Prabha Rentals</h4>
          <ul className="mt-5 space-y-2.5 text-sm">
            <li><Link className="hover:text-white" to="/rentals?category=RESIDENTIAL&types=FLAT">Flats for Rent</Link></li>
            <li><Link className="hover:text-white" to="/rentals?category=RESIDENTIAL&types=VILLA">Villas for Rent</Link></li>
            <li><Link className="hover:text-white" to="/rentals?category=RESIDENTIAL&types=INDEPENDENT_HOUSE">Independent Houses</Link></li>
            <li><Link className="hover:text-white" to="/rentals?category=COMMERCIAL&types=OFFICE_SPACE">Office Spaces</Link></li>
            <li><Link className="hover:text-white" to="/rentals?category=COMMERCIAL&types=SHOP">Shops</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-sans text-xs font-bold uppercase tracking-[0.2em] text-gold-400">Get in touch</h4>
          <ul className="mt-5 space-y-3.5 text-sm">
            {c.office_address && (
              <li className="flex gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />{c.office_address}</li>
            )}
            {c.contact_phone && (
              <li className="flex gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                <a className="hover:text-white" href={`tel:${c.contact_phone.replace(/\s/g, '')}`}>{c.contact_phone}</a>
              </li>
            )}
            {c.contact_email && (
              <li className="flex gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                <a className="hover:text-white" href={`mailto:${c.contact_email}`}>{c.contact_email}</a>
              </li>
            )}
            {c.office_hours && (
              <li className="flex gap-3"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />{c.office_hours}</li>
            )}
          </ul>
        </div>
      </div>

      {locs.length > 0 && (
        <div className="container-x relative hidden gap-6 border-t border-white/10 py-8 md:grid md:grid-cols-3">
          <SearchGroup title="Buy in Hyderabad" links={[
            ...locs.slice(0, 5).map((l) => ({ to: `/sales?location=${encodeURIComponent(l.locality)}`, l: `Properties in ${l.locality}` })),
            { to: '/sales?category=RESIDENTIAL&types=OPEN_PLOT&maxPrice=5000000', l: 'Plots under ₹50 L' },
            { to: '/sales?category=RESIDENTIAL&bedrooms=3', l: '3 BHK homes for sale' },
            { to: '/sales?category=RESIDENTIAL&types=VILLA', l: 'Villas for sale' },
          ]} />
          <SearchGroup title="Rent in Hyderabad" links={[
            ...locs.slice(0, 5).map((l) => ({ to: `/rentals?location=${encodeURIComponent(l.locality)}`, l: `Rentals in ${l.locality}` })),
            { to: '/rentals?category=RESIDENTIAL&bedrooms=2', l: '2 BHK for rent' },
            { to: '/rentals?category=RESIDENTIAL&maxPrice=25000', l: 'Homes under ₹25,000/month' },
            { to: '/rentals?category=RESIDENTIAL&furnishing=FULLY_FURNISHED', l: 'Fully furnished homes' },
          ]} />
          <SearchGroup title="Commercial" links={[
            { to: '/rentals?category=COMMERCIAL&types=OFFICE_SPACE', l: 'Office space for rent' },
            { to: '/rentals?category=COMMERCIAL&types=SHOP', l: 'Shops for rent' },
            { to: '/sales?category=COMMERCIAL', l: 'Commercial property for sale' },
            ...locs.slice(0, 3).map((l) => ({ to: `/rentals?category=COMMERCIAL&location=${encodeURIComponent(l.locality)}`, l: `Commercial in ${l.locality}` })),
            { to: '/pricing', l: 'List your property (owner plans)' },
          ]} />
        </div>
      )}

      <div className="relative border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-6 text-xs text-white/45 sm:flex-row">
          <p>© {year} Prabha Landmarks. All rights reserved.</p>
          <div className="flex gap-5">
            <Link to="/about" className="hover:text-white">About</Link>
            <Link to="/contact" className="hover:text-white">Contact</Link>
            <Link to="/privacy" className="hover:text-white">Privacy</Link>
            <Link to="/terms" className="hover:text-white">Terms</Link>
            <Link to="/refunds" className="hover:text-white">Refunds</Link>
          </div>
        </div>
        <DeveloperCredit />
      </div>
    </footer>
  )
}

function SearchGroup({ title, links }: { title: string; links: { to: string; l: string }[] }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/40">{title}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {links.map((x) => (
          <li key={x.to}>
            <Link to={x.to} className="inline-block rounded-full border border-white/10 px-3 py-1 text-xs hover:border-gold-400 hover:text-white">
              {x.l}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

const SOCIAL = [
  { k: 'facebook_url', label: 'Facebook', d: 'M13.5 21.9v-7.7h2.6l.4-3h-3V9.3c0-.9.3-1.5 1.5-1.5h1.6V5.1c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6v7.7C5.6 21.2 2 17 2 12 2 6.5 6.5 2 12 2s10 4.5 10 10c0 5-3.6 9.2-8.5 9.9Z' },
  { k: 'instagram_url', label: 'Instagram', d: 'M12 2.2c3.2 0 3.6 0 4.8.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1 .4 2.2.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .4-2.2.4-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-1.2-.1-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2Zm0 4.9a4.9 4.9 0 1 0 0 9.8 4.9 4.9 0 0 0 0-9.8Zm0 8.1a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4Zm5.1-9.4a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Z' },
  { k: 'youtube_url', label: 'YouTube', d: 'M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15V9l5.2 3-5.2 3Z' },
]

const BRAND: Record<string, string> = { facebook_url: '#1877F2', instagram_url: '#E4405F', youtube_url: '#FF0000' }

/** Official social accounts as labelled, brand-coloured buttons (dark footer or light drawer). */
export function SocialLinks({ c, tone = 'dark', className = '' }: { c: Record<string, string>; tone?: 'dark' | 'light'; className?: string }) {
  const items = SOCIAL.filter((s) => c[s.k])
  if (!items.length) return null
  return (
    <div className={`flex flex-wrap gap-2.5 ${className}`}>
      {items.map((s) => (
        <a
          key={s.k}
          href={c[s.k]}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Prabha Landmarks on ${s.label}`}
          className={
            tone === 'dark'
              ? 'group inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] py-2 pl-2 pr-4 text-sm font-semibold text-white transition duration-300 hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/10'
              : 'group inline-flex items-center gap-2.5 rounded-full border border-line bg-white py-2 pl-2 pr-4 text-sm font-semibold text-ink-900 transition hover:border-ink-900/30'
          }
        >
          <span className="grid h-8 w-8 place-items-center rounded-full text-white shadow-sm transition group-hover:scale-110" style={{ background: BRAND[s.k] }}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
              <path d={s.d} />
            </svg>
          </span>
          {s.label}
        </a>
      ))}
    </div>
  )
}

/** A quiet developer credit under the footer. */
export function DeveloperCredit({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? 'text-[10.5px] leading-relaxed text-muted' : 'border-t border-white/5 bg-black/20 pb-20 sm:pb-0'}>
      <div className={compact ? '' : 'container-x flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-3 text-[11px] text-white/35'}>
        <span>
          Designed &amp; developed by{' '}
          <a href={DEV.whatsapp} target="_blank" rel="noopener noreferrer" className={compact ? 'font-semibold text-ink-800 hover:underline' : 'font-semibold text-white/60 hover:text-gold-400'}>
            {DEV.name}
          </a>
        </span>
        {!compact && (
          <span className="flex items-center gap-2">
            <a href={DEV.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp the developer" className="hover:text-gold-400">WhatsApp</a>
            <span aria-hidden>·</span>
            <a href={DEV.linkedin} target="_blank" rel="noopener noreferrer" aria-label="Developer on LinkedIn" className="hover:text-gold-400">LinkedIn</a>
          </span>
        )}
      </div>
    </div>
  )
}

const DEV = {
  name: 'L V V Nagendra',
  whatsapp: 'https://wa.me/919966590280',
  linkedin: 'https://www.linkedin.com/in/flash-developer',
}

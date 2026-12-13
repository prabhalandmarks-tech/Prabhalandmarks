/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, Phone, UserRound, Heart, LogOut, ChevronRight, Building2, KeyRound, Info, Mail, Home, Plus, X, Megaphone } from 'lucide-react'
import { Logo } from './Logo'
import { Drawer } from './ui'
import { useAuth } from '../lib/auth'
import { useMeta } from '../lib/queries'
import { SocialLinks } from './Footer'
import { cn } from '../lib/format'

const NAV = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/sales', label: 'Explore Sales', icon: Building2 },
  { to: '/rentals', label: 'Explore Rentals', icon: KeyRound },
  { to: '/about', label: 'About Us', icon: Info },
  { to: '/contact', label: 'Contact Us', icon: Mail },
]

const DISMISS_KEY = 'pl.announcement.dismissed'

/** Admin-controlled strip above the header (Settings → Announcement). Dismissal is remembered per message. */
export function useAnnouncement() {
  const { data: meta } = useMeta()
  const text = meta?.contact?.announcement_text?.trim() ?? ''
  const link = meta?.contact?.announcement_link?.trim() ?? ''
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISS_KEY) ?? '')
  // Header and layout both use this hook; keep them in step when either dismisses.
  useEffect(() => {
    const on = () => setDismissed(localStorage.getItem(DISMISS_KEY) ?? '')
    window.addEventListener('pl-announcement', on)
    return () => window.removeEventListener('pl-announcement', on)
  }, [])
  return {
    text,
    link,
    visible: !!text && dismissed !== text,
    dismiss: () => {
      localStorage.setItem(DISMISS_KEY, text)
      window.dispatchEvent(new Event('pl-announcement'))
    },
  }
}

/** Height of the announcement strip, used by the layout to keep page content clear of it. */
export const ANNOUNCEMENT_HEIGHT = 36

function AnnouncementBar({ text, link, onClose }: { text: string; link: string; onClose: () => void }) {
  const inner = (
    <>
      <Megaphone className="h-3.5 w-3.5 shrink-0 text-gold-400" />
      <span className="truncate">{text}</span>
      {link && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-gold-400" />}
    </>
  )
  return (
    <div className="relative flex items-center justify-center bg-ink-950 px-10 text-[13px] font-medium text-white" style={{ height: ANNOUNCEMENT_HEIGHT }}>
      {link ? (
        link.startsWith('/') ? (
          <Link to={link} className="flex min-w-0 items-center gap-2 hover:text-gold-400">{inner}</Link>
        ) : (
          <a href={link} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-2 hover:text-gold-400">{inner}</a>
        )
      ) : (
        <span className="flex min-w-0 items-center gap-2">{inner}</span>
      )}
      <button onClick={onClose} className="absolute right-2 rounded p-1.5 text-white/60 hover:text-white" aria-label="Dismiss announcement">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

export function Header() {
  const ann = useAnnouncement()
  const { user, signOut, requireAuth } = useAuth()
  const { data: meta } = useMeta()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const loc = useLocation()
  const overHero = loc.pathname === '/' && !scrolled

  useEffect(() => setOpen(false), [loc.pathname, loc.search])
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  const phone = meta?.contact?.contact_phone

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-all duration-300',
        overHero ? 'bg-transparent' : 'border-b border-line/80 bg-ivory/92 shadow-[0_1px_0_rgb(0_0_0/0.02)] backdrop-blur-md',
      )}
    >
      {ann.visible && <AnnouncementBar text={ann.text} link={ann.link} onClose={ann.dismiss} />}
      <div className="container-x flex h-[72px] items-center justify-between gap-6">
        <Link to="/" aria-label="Prabha Landmarks home" className="shrink-0">
          <Logo variant={overHero ? 'light' : 'dark'} className="h-9 sm:h-10" />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                cn(
                  'relative whitespace-nowrap rounded-lg px-3 py-2 text-[14px] font-semibold transition',
                  overHero ? 'text-white/85 hover:text-white' : 'text-ink-800 hover:text-ink-900',
                  isActive && (overHero ? 'text-white' : 'text-ink-900'),
                  isActive &&
                    'after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-gold-500',
                )
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {phone && (
            <a
              href={`tel:${phone.replace(/\s/g, '')}`}
              className={cn(
                'hidden items-center gap-2 whitespace-nowrap text-sm font-semibold 2xl:flex',
                overHero ? 'text-white' : 'text-ink-800',
              )}
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gold-500/15 text-gold-500">
                <Phone className="h-4 w-4" />
              </span>
              {phone}
            </a>
          )}
          <Link
            to="/contact?topic=list"
            className={'btn-gold btn-sm hidden md:inline-flex'}
          >
            <Plus className="h-4 w-4" /> List your property
          </Link>
          {user ? (
            <Link to="/account" className={cn('btn btn-sm hidden sm:inline-flex', overHero ? 'btn-light' : 'btn-outline')}>
              <UserRound className="h-4 w-4" /> {user.fullName.split(' ')[0]}
            </Link>
          ) : (
            <button
              onClick={() => requireAuth()}
              className={cn('btn btn-sm hidden sm:inline-flex', overHero ? 'btn-light' : 'btn-outline')}
            >
              <UserRound className="h-4 w-4" /> Login / Register
            </button>
          )}
          <button
            onClick={() => setOpen(true)}
            className={cn(
              'grid h-10 w-10 place-items-center rounded-lg lg:hidden',
              overHero ? 'text-white hover:bg-white/10' : 'text-ink-900 hover:bg-sand',
            )}
            aria-label="Open menu"
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </div>

      <Drawer open={open} onClose={() => setOpen(false)} title={<Logo className="h-8" />}>
        <nav className="p-3" aria-label="Mobile">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-3.5 text-[15px] font-semibold',
                  isActive ? 'bg-ink-900 text-white' : 'text-ink-900 hover:bg-sand',
                )
              }
            >
              <n.icon className="h-5 w-5 opacity-80" />
              <span className="flex-1">{n.label}</span>
              <ChevronRight className="h-4 w-4 opacity-50" />
            </NavLink>
          ))}
        </nav>
        <div className="mx-3 mb-3">
          <Link to="/contact?topic=list" className="btn-gold w-full">
            <Plus className="h-4 w-4" /> List your property
          </Link>
        </div>
        <div className="mx-3 border-t border-line pt-3">
          {user ? (
            <>
              <Link to="/account" className="flex items-center gap-3 rounded-xl px-3 py-3 font-semibold hover:bg-sand">
                <UserRound className="h-5 w-5 text-gold-600" /> My Account
              </Link>
              <Link to="/account?tab=saved" className="flex items-center gap-3 rounded-xl px-3 py-3 font-semibold hover:bg-sand">
                <Heart className="h-5 w-5 text-gold-600" /> Saved Properties
              </Link>
              <button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 font-semibold text-red-700 hover:bg-red-50">
                <LogOut className="h-5 w-5" /> Logout
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                setOpen(false)
                requireAuth()
              }}
              className="btn-primary w-full"
            >
              <UserRound className="h-4 w-4" /> Login / Register
            </button>
          )}
        </div>
        {phone && (
          <a href={`tel:${phone.replace(/\s/g, '')}`} className="m-3 mt-4 flex items-center gap-3 rounded-xl bg-sand p-4">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-ink-900 text-white">
              <Phone className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-xs text-muted">Talk to a property advisor</span>
              <span className="font-semibold">{phone}</span>
            </span>
          </a>
        )}
        {meta?.contact && (
          <div className="m-3 mt-2 border-t border-line pt-4">
            <p className="px-1 text-[11px] font-bold uppercase tracking-[0.2em] text-muted">Follow us</p>
            <SocialLinks c={meta.contact} tone="light" className="mt-3" />
          </div>
        )}
      </Drawer>
    </header>
  )
}

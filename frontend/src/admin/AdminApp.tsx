/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  Building2,
  ChevronsLeft,
  ExternalLink,
  KeyRound,
  LayoutDashboard,
  ListPlus,
  Loader2,
  LogOut,
  Menu,
  CreditCard,
  Megaphone,
  MessageSquareQuote,
  MessageSquareText,
  ScrollText,
  Settings,
  Shapes,
  Users,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ClipboardCheck,
  UsersRound,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../lib/auth'
import { api, errorMessage } from '../lib/api'
import type { User } from '../lib/types'
import { Logo } from '../components/Logo'
import { DeveloperCredit } from '../components/Footer'
import { Drawer, Spinner } from '../components/ui'
import { cn } from '../lib/format'

const Dashboard = lazy(() => import('./Dashboard'))
const Properties = lazy(() => import('./Properties'))
const PropertyWizard = lazy(() => import('./PropertyWizard'))
const Enquiries = lazy(() => import('./Enquiries'))
const UsersPage = lazy(() => import('./Users'))
const Catalog = lazy(() => import('./Catalog'))
const SettingsPage = lazy(() => import('./Settings'))
const Activity = lazy(() => import('./Activity'))
const Approvals = lazy(() => import('./Approvals'))
const StaffPage = lazy(() => import('./Staff'))
const ReviewsPage = lazy(() => import('./Reviews'))
const MarketingPage = lazy(() => import('./Marketing'))
const PlansPage = lazy(() => import('./Plans'))
const MyAccount = lazy(() => import('./Settings').then((m) => ({ default: () => <div className="max-w-3xl"><m.ChangePassword /></div> })))

type NavItem = { to: string; label: string; icon: typeof Building2; end?: boolean; match?: string; badge?: 'approvals' }

const STAFF_NAV: { group: string; items: NavItem[] }[] = [
  {
    group: 'Listings',
    items: [
      { to: '/admin/properties/new', label: 'List Property', icon: ListPlus },
      { to: '/admin/properties', label: 'My listings', icon: Building2 },
    ],
  },
  { group: 'Account', items: [{ to: '/admin/account', label: 'Change password', icon: KeyRound }] },
]

const NAV: { group: string; items: NavItem[] }[] = [
  { group: 'Overview', items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  {
    group: 'Listings',
    items: [
      { to: '/admin/properties/new', label: 'List Property', icon: ListPlus },
      { to: '/admin/properties?division=SALES', label: 'Sales Management', icon: Building2, match: 'division=SALES' },
      { to: '/admin/properties?division=RENTALS', label: 'Rental Management', icon: KeyRound, match: 'division=RENTALS' },
      { to: '/admin/approvals', label: 'Approvals', icon: ClipboardCheck, badge: 'approvals' },
      { to: '/admin/categories', label: 'Categories', icon: Shapes },
    ],
  },
  {
    group: 'Team',
    items: [{ to: '/admin/staff', label: 'Staff', icon: UsersRound }],
  },
  {
    group: 'Customers',
    items: [
      { to: '/admin/enquiries', label: 'Enquiries', icon: MessageSquareText },
      { to: '/admin/users', label: 'Users', icon: Users },
      { to: '/admin/reviews', label: 'Reviews', icon: MessageSquareQuote },
      { to: '/admin/marketing', label: 'Marketing', icon: Megaphone },
    ],
  },
  {
    group: 'Owner plans',
    items: [{ to: '/admin/plans', label: 'Plans & payments', icon: CreditCard }],
  },
  {
    group: 'System',
    items: [
      { to: '/admin/activity', label: 'Audit log', icon: ScrollText },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
]

export default function AdminApp() {
  const { admin } = useAuth()
  useEffect(() => {
    document.title = 'Admin | Prabha Landmarks'
  }, [])
  return (
    <Routes>
      <Route path="login" element={admin ? <Navigate to="/admin" replace /> : <AdminLogin />} />
      <Route path="*" element={admin ? <Shell /> : <Navigate to="/admin/login" replace />} />
    </Routes>
  )
}

function useRole() {
  const { admin } = useAuth()
  return { isStaff: admin?.role === 'STAFF', isSuper: admin?.role === 'SUPER_ADMIN' }
}

function Shell() {
  const { isStaff } = useRole()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('pl.admin.nav') === '1')
  const [mobile, setMobile] = useState(false)
  const loc = useLocation()
  // close the mobile menu after navigating (adjusting state during render, not in an effect)
  const navKey = loc.pathname + loc.search
  const [lastNav, setLastNav] = useState(navKey)
  if (navKey !== lastNav) {
    setLastNav(navKey)
    setMobile(false)
  }
  useEffect(() => localStorage.setItem('pl.admin.nav', collapsed ? '1' : '0'), [collapsed])

  return (
    <div className="min-h-screen bg-[#f6f4ef]">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line bg-white transition-[width] duration-200 lg:flex',
          collapsed ? 'w-[76px]' : 'w-[260px]',
        )}
      >
        <SidebarContent collapsed={collapsed} />
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="m-3 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold text-muted hover:bg-sand"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronsLeft className={cn('h-4 w-4 transition', collapsed && 'rotate-180')} />
          {!collapsed && 'Collapse'}
        </button>
        {!collapsed && (
          <div className="border-t border-line px-5 py-3">
            <DeveloperCredit compact />
          </div>
        )}
      </aside>

      <Drawer open={mobile} onClose={() => setMobile(false)} side="left">
        <SidebarContent collapsed={false} />
      </Drawer>

      <div className={cn('transition-[padding] duration-200', collapsed ? 'lg:pl-[76px]' : 'lg:pl-[260px]')}>
        <TopBar onMenu={() => setMobile(true)} />
        <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
          <Suspense
            fallback={
              <div className="grid h-[50vh] place-items-center">
                <Spinner className="h-7 w-7" />
              </div>
            }
          >
            {isStaff ? (
              <Routes>
                <Route index element={<Navigate to="/admin/properties" replace />} />
                <Route path="properties" element={<Properties />} />
                <Route path="properties/new" element={<PropertyWizard />} />
                <Route path="properties/:id/edit" element={<PropertyWizard />} />
                <Route path="account" element={<MyAccount />} />
                <Route path="*" element={<Navigate to="/admin/properties" replace />} />
              </Routes>
            ) : (
            <Routes>
              <Route index element={<Dashboard />} />
              <Route path="approvals" element={<Approvals />} />
              <Route path="staff" element={<StaffPage />} />
              <Route path="properties" element={<Properties />} />
              <Route path="properties/new" element={<PropertyWizard />} />
              <Route path="properties/:id/edit" element={<PropertyWizard />} />
              <Route path="enquiries" element={<Enquiries />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="reviews" element={<ReviewsPage />} />
              <Route path="marketing" element={<MarketingPage />} />
              <Route path="plans" element={<PlansPage />} />
              <Route path="categories" element={<Catalog />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="activity" element={<Activity />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
            )}
          </Suspense>
        </main>
      </div>
    </div>
  )
}

function SidebarContent({ collapsed }: { collapsed: boolean }) {
  const loc = useLocation()
  const { isStaff, isSuper } = useRole()
  const pending = useQuery({
    queryKey: ['admin', 'approvals'],
    queryFn: () => api<unknown[]>('/api/admin/approvals'),
    enabled: !isStaff,
    refetchInterval: 60_000,
  }).data?.length ?? 0
  const groups = isStaff ? STAFF_NAV : NAV.filter((g) => (g.group !== 'Team' && g.group !== 'Owner plans') || isSuper)
  return (
    <div className="flex h-full flex-1 flex-col overflow-y-auto">
      <Link to="/admin" className={cn('flex h-[72px] shrink-0 items-center border-b border-line', collapsed ? 'justify-center' : 'px-6')}>
        {collapsed ? (
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink-900 font-display text-lg font-semibold text-gold-400">P</span>
        ) : (
          <Logo className="h-9" />
        )}
      </Link>
      <nav className="flex-1 space-y-6 p-3 pt-5">
        {groups.map((g) => (
          <div key={g.group}>
            {!collapsed && <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted/80">{g.group}</p>}
            <ul className="space-y-1">
              {g.items.map((it) => {
                const match = it.match
                const active = match
                  ? loc.pathname === '/admin/properties' && loc.search.includes(match)
                  : it.to === '/admin'
                    ? loc.pathname === '/admin'
                    : loc.pathname === it.to.split('?')[0]
                return (
                  <li key={it.to}>
                    <NavLink
                      to={it.to}
                      title={collapsed ? it.label : undefined}
                      className={cn(
                        'relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-semibold transition',
                        collapsed && 'justify-center px-0',
                        active ? 'bg-ink-900 text-white shadow-card' : 'text-ink-800 hover:bg-sand',
                        it.to === '/admin/properties/new' && !active && 'text-gold-700',
                      )}
                    >
                      <it.icon className={cn('h-[18px] w-[18px] shrink-0', active && 'text-gold-400')} />
                      {!collapsed && <span className="flex-1">{it.label}</span>}
                      {it.badge === 'approvals' && pending > 0 && (
                        <span className={cn('grid h-5 min-w-5 place-items-center rounded-full bg-gold-500 px-1.5 text-[11px] font-bold text-ink-950', collapsed && 'absolute ml-6 -mt-5')}>
                          {pending}
                        </span>
                      )}
                    </NavLink>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  )
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const { admin, signOutAdmin } = useAuth()
  const { isStaff } = useRole()
  const nav = useNavigate()
  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-4 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button onClick={onMenu} className="grid h-10 w-10 place-items-center rounded-lg hover:bg-sand lg:hidden" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
        <p className="hidden truncate text-sm text-muted lg:block">
          {isStaff ? 'Staff Console' : admin?.role === 'SUPER_ADMIN' ? 'Super Admin Console' : 'Admin Console'} · <span className="font-semibold text-ink-900">Prabha Landmarks</span>
        </p>
      </div>
      <div className="flex items-center gap-2 sm:gap-3">
        <a href="/" target="_blank" rel="noopener" className="btn-ghost btn-sm hidden whitespace-nowrap md:inline-flex">
          <ExternalLink className="h-4 w-4" /> View website
        </a>
        <Link to="/admin/properties/new" className="btn-gold btn-sm">
          <ListPlus className="h-4 w-4" /> <span className="hidden whitespace-nowrap sm:inline">List Property</span>
        </Link>
        <div className="flex items-center gap-2.5 border-l border-line pl-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-ink-900 text-sm font-bold text-gold-400">
            {admin?.fullName.charAt(0)}
          </span>
          <div className="hidden leading-tight xl:block">
            <p className="text-sm font-semibold">{admin?.fullName}</p>
            <p className="text-[11px] text-muted">{admin?.email}</p>
          </div>
          <Link
            to={isStaff ? '/admin/account' : '/admin/settings#password'}
            className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-sand hover:text-ink-900"
            aria-label="Change password"
            title="Change password"
          >
            <KeyRound className="h-4 w-4" />
          </Link>
          <button
            onClick={() => {
              signOutAdmin()
              nav('/admin/login')
            }}
            className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  )
}

function AdminLogin() {
  const { signInAdmin } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const r = await api<{ token: string; user: User }>('/api/auth/admin/login', { body: { email, password } })
      signInAdmin(r.token, r.user)
      nav('/admin', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen bg-ivory lg:grid-cols-[1.05fr_1fr]">
      {/* brand panel */}
      <div className="relative hidden overflow-hidden bg-ink-950 lg:block">
        <img src="/images/apartment-night.webp" alt="" className="login-kenburns absolute inset-0 h-full w-full object-cover opacity-50" />
        <div className="absolute inset-0 bg-gradient-to-br from-ink-950/90 via-ink-950/55 to-ink-900/80" />
        <div className="pointer-events-none absolute -left-24 top-1/3 h-80 w-80 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="relative flex h-full flex-col justify-between p-12 xl:p-16 text-white">
          <Logo variant="light" className="h-12 animate-fade-up" />
          <div className="max-w-lg animate-fade-up [animation-delay:120ms]">
            <p className="eyebrow">Prabha Landmarks Console</p>
            <h1 className="mt-5 text-[44px] font-medium leading-[1.08] xl:text-[52px]">
              Manage every landmark <span className="italic text-gold-400">from one place.</span>
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-white/70">
              Listings, enquiries, customers, staff and approvals for Prabha Sales and Prabha Rentals.
            </p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                { icon: LayoutDashboard, t: 'Live analytics' },
                { icon: ClipboardCheck, t: 'Staff approvals' },
                { icon: MessageSquareText, t: 'Enquiry tracking' },
              ].map((f, i) => (
                <li
                  key={f.t}
                  className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 text-sm font-semibold backdrop-blur animate-fade-up"
                  style={{ animationDelay: `${250 + i * 90}ms` }}
                >
                  <f.icon className="h-4 w-4 shrink-0 text-gold-400" /> {f.t}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-white/40">© {new Date().getFullYear()} Prabha Landmarks · Secure console · All actions are logged</p>
        </div>
      </div>

      {/* sign-in */}
      <div className="relative flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="pointer-events-none absolute right-0 top-0 h-64 w-64 rounded-full bg-gold-100 blur-3xl" />
        <form onSubmit={submit} className="relative w-full max-w-[420px] animate-fade-up rounded-3xl border border-line bg-white p-7 shadow-lift sm:p-9">
          <Logo className="mb-8 h-10 lg:hidden" />
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ink-900 text-gold-400 shadow-card">
            <Lock className="h-5 w-5" />
          </span>
          <h2 className="mt-5 text-[30px] font-medium leading-tight">Welcome back</h2>
          <p className="mt-1.5 text-sm text-muted">Sign in to the Prabha Landmarks console. Staff use the email and password given by the admin.</p>
          <label className="mt-7 block">
            <span className="field-label">Email</span>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input className="input pl-10" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
          </label>
          <label className="mt-4 block">
            <span className="field-label">Password</span>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                className="input px-10"
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink-900" aria-label="Toggle password visibility">
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>
          {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}
          <button className="btn-primary mt-6 w-full py-3.5 text-[15px]" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Sign in
          </button>
          <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted">
            <Lock className="h-3 w-3" /> Authorised personnel only. All actions are logged.
          </p>
        </form>
        <Link to="/" className="relative mt-6 text-sm font-medium text-muted hover:text-ink-900">
          ← Back to website
        </Link>
        <div className="relative mt-8 text-center"><DeveloperCredit compact /></div>
      </div>
    </div>
  )
}

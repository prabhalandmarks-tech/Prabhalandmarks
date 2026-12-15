/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, Heart, Loader2, LogOut, MessageSquareText, UserRound } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { api, errorMessage } from '../lib/api'
import type { MyEnquiry, PropertyCard as Card, User } from '../lib/types'
import { PropertyCard, PropertyCardSkeleton } from '../components/PropertyCard'
import { EmptyState, Field } from '../components/ui'
import { cn, formatDate, img, priceLabel } from '../lib/format'
import { useToast } from '../lib/toast'
import { usePageMeta } from '../lib/seo'
import { MyListings } from './MyListings'

const TABS = [
  { k: 'saved', l: 'Saved properties', icon: Heart },
  { k: 'enquiries', l: 'My enquiries', icon: MessageSquareText },
  { k: 'listings', l: 'My listings', icon: Building2 },
  { k: 'profile', l: 'Profile', icon: UserRound },
] as const

const STATUS_LABEL: Record<string, { l: string; c: string }> = {
  NEW: { l: 'Received', c: 'bg-ink-50 text-ink-700' },
  CONTACTED: { l: 'Advisor contacted', c: 'bg-gold-100 text-gold-700' },
  SITE_VISIT: { l: 'Site visit', c: 'bg-emerald-50 text-emerald-700' },
  CLOSED: { l: 'Closed', c: 'bg-sand text-muted' },
}

export default function Account() {
  const { user, signOut, requireAuth } = useAuth()
  const [sp, setSp] = useSearchParams()
  const tab = (sp.get('tab') as (typeof TABS)[number]['k']) ?? 'saved'

  usePageMeta('My account', undefined, { noindex: true })

  if (!user) {
    return (
      <div className="container-x pb-10 pt-36">
        <EmptyState
          icon={<UserRound className="h-6 w-6" />}
          title="Sign in to view your account"
          body="See your saved properties, enquiries and profile in one place."
          action={
            <button className="btn-primary" onClick={() => requireAuth()}>
              Login / Register
            </button>
          }
        />
      </div>
    )
  }

  return (
    <div className="container-x pb-10 pt-32">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">My account</p>
          <h1 className="mt-3 text-4xl font-medium">Hello, {user.fullName.split(' ')[0]}</h1>
          <p className="mt-1 text-sm text-muted">
            +91 {user.mobile} · {user.email}
          </p>
        </div>
        <button onClick={signOut} className="btn-outline btn-sm self-start">
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>

      <div className="mt-8 flex gap-2 overflow-x-auto border-b border-line no-scrollbar">
        {TABS.map((t) => (
          <button
            key={t.k}
            onClick={() => setSp({ tab: t.k })}
            className={cn(
              '-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition',
              tab === t.k ? 'border-gold-500 text-ink-900' : 'border-transparent text-muted hover:text-ink-900',
            )}
          >
            <t.icon className="h-4 w-4" /> {t.l}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === 'saved' && <Saved />}
        {tab === 'enquiries' && <Enquiries />}
        {tab === 'listings' && <MyListings />}
        {tab === 'profile' && <Profile user={user} />}
      </div>
    </div>
  )
}

function Saved() {
  const { data, isLoading } = useQuery({ queryKey: ['me', 'saved'], queryFn: () => api<Card[]>('/api/me/saved') })
  if (isLoading)
    return (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <PropertyCardSkeleton key={i} />
        ))}
      </div>
    )
  if (!data?.length)
    return (
      <EmptyState
        icon={<Heart className="h-6 w-6" />}
        title="No saved properties yet"
        body="Tap the heart on any property to shortlist it here."
        action={<Link to="/sales" className="btn-primary">Browse properties</Link>}
      />
    )
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {data.map((p) => (
        <PropertyCard key={p.id} p={p} />
      ))}
    </div>
  )
}

function Enquiries() {
  const { data, isLoading } = useQuery({ queryKey: ['me', 'enquiries'], queryFn: () => api<MyEnquiry[]>('/api/me/enquiries') })
  if (isLoading) return <div className="skeleton h-40 w-full" />
  if (!data?.length)
    return (
      <EmptyState
        icon={<MessageSquareText className="h-6 w-6" />}
        title="No enquiries yet"
        body="When you tap “Interested” on a property, it will appear here with its status."
      />
    )
  return (
    <ul className="space-y-3">
      {data.map((e) => (
        <li key={e.id} className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4 sm:flex-row sm:items-center">
          {e.property ? (
            <Link to={`/property/${e.property.code}`} className="flex min-w-0 flex-1 items-center gap-4">
              <img src={img(e.property.coverImage, 300)} alt="" className="h-20 w-28 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0">
                <p className="line-clamp-1 font-semibold">{e.property.title}</p>
                <p className="text-xs text-muted">
                  {e.property.code} · {e.property.locality}
                </p>
                <p className="mt-1 font-display text-lg font-semibold">{priceLabel(e.property.division, e.property.price)}</p>
              </div>
            </Link>
          ) : (
            <p className="flex-1 text-sm">General enquiry</p>
          )}
          <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
            <span className={cn('badge', STATUS_LABEL[e.status].c)}>{STATUS_LABEL[e.status].l}</span>
            <span className="text-xs text-muted">{formatDate(e.createdAt, true)}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}

function Profile({ user }: { user: User }) {
  const { updateUser } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const [name, setName] = useState(user.fullName)
  const [email, setEmail] = useState(user.email)
  const [busy, setBusy] = useState(false)
  async function save(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const u = await api<User>('/api/me', { method: 'PUT', body: { fullName: name, email } })
      updateUser(u)
      qc.invalidateQueries({ queryKey: ['me'] })
      toast.success('Profile updated')
    } catch (err) {
      toast.error('Could not update profile', errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={save} className="card max-w-xl space-y-5 p-6 sm:p-8">
      <Field label="Full name" required>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
      </Field>
      <Field label="Email address" required>
        <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </Field>
      <Field label="Mobile number" hint="Your mobile number is your login and cannot be changed here.">
        <input className="input bg-sand" value={'+91 ' + (user.mobile ?? '')} disabled />
      </Field>
      <button className="btn-primary" disabled={busy}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
      </button>
    </form>
  )
}

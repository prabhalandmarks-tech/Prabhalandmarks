/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight, Crown, Megaphone, Sparkles } from 'lucide-react'
import { usePlans, usePosts } from '../lib/queries'
import { cn, formatDate, img } from '../lib/format'
import type { Plan, Post } from '../lib/types'
import { Modal } from './ui'

const SLIDE_MS = 6500
const rupees = (n: number) => '₹' + n.toLocaleString('en-IN')

type Slide = { kind: 'post'; post: Post } | { kind: 'plans'; plans: Plan[] }

/** The admin's offers plus a built-in "list your property" slide. */
function useSlides(): Slide[] {
  const posts = usePosts().data ?? []
  const plans = (usePlans().data?.plans ?? []).filter((p) => p.active)
  const slides: Slide[] = posts.map((post) => ({ kind: 'post', post }))
  if (plans.length) slides.splice(Math.min(2, slides.length), 0, { kind: 'plans', plans })
  return slides
}

/** Thin, endlessly scrolling strip of current offers, shown just under the hero. */
export function OffersTicker() {
  const slides = useSlides()
  const [open, setOpen] = useState<Post | null>(null)
  if (!slides.length) return null
  const items = slides.map((s, k) =>
    s.kind === 'post' ? (
      <button key={'p' + k} type="button" onClick={() => setOpen(s.post)} className="flex shrink-0 items-center gap-2.5 whitespace-nowrap px-6 hover:text-gold-200">
        <span className="rounded-full bg-gold-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink-950">{s.post.tag || 'Update'}</span>
        <span className="text-[13px] font-medium">{s.post.title}</span>
      </button>
    ) : (
      <Link key={'plans' + k} to="/pricing" className="flex shrink-0 items-center gap-2.5 whitespace-nowrap px-6 hover:text-gold-200">
        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink-950">Owners</span>
        <span className="text-[13px] font-medium">List your property on Prabha Landmarks from {rupees(Math.min(...s.plans.map((p) => p.priceRupees)))}</span>
      </Link>
    ),
  )
  // repeat so the strip is always wider than the screen, then twice for a seamless loop
  const reps = Math.max(1, Math.ceil(6 / items.length))
  const row = Array.from({ length: reps }, (_, r) => items.map((el) => <span key={r + '-' + el.key} className="flex items-center">{el}<span className="text-gold-500" aria-hidden>✦</span></span>))
  return (
    <div className="ticker group relative overflow-hidden border-y border-ink-800 bg-ink-950 text-white" aria-label="Current offers">
      <div className="ticker-track flex w-max py-2.5" style={{ animationDuration: `${Math.max(25, items.length * reps * 7)}s` }}>
        <div className="flex">{row}</div>
        <div className="flex" aria-hidden>{row}</div>
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-ink-950" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-ink-950" />
      {open && <PostModal post={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

/** "Offers & updates": an auto-playing, swipeable showcase of the admin's posts. */
export function OffersUpdates() {
  const slides = useSlides()
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const [open, setOpen] = useState<Post | null>(null)
  const swipe = useRef<number | null>(null)
  const n = slides.length
  const go = (k: number) => setI(((k % n) + n) % n)

  useEffect(() => { if (i >= n && n) setI(0) }, [i, n])
  // stop while the tab is hidden
  useEffect(() => {
    const vis = () => setPaused(document.hidden)
    document.addEventListener('visibilitychange', vis)
    return () => document.removeEventListener('visibilitychange', vis)
  }, [])

  if (!n) return null

  return (
    <section className="container-x pt-14 sm:pt-20" aria-roledescription="carousel" aria-labelledby="offers-title">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow flex items-center gap-2"><Megaphone className="h-3.5 w-3.5" /> What's new</p>
          <h2 id="offers-title" className="mt-2 text-[26px] font-medium leading-tight sm:text-[34px]">Offers &amp; updates</h2>
        </div>
        {n > 1 && (
          <div className="hidden items-center gap-2 sm:flex">
            <span className="mr-2 text-sm tabular-nums text-muted">{String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</span>
            <ArrowBtn label="Previous offer" onClick={() => go(i - 1)}><ChevronLeft className="h-5 w-5" /></ArrowBtn>
            <ArrowBtn label="Next offer" onClick={() => go(i + 1)}><ChevronRight className="h-5 w-5" /></ArrowBtn>
          </div>
        )}
      </div>

      <div
        className="relative isolate h-[480px] overflow-hidden rounded-[28px] bg-ink-950 shadow-lift sm:h-[440px] lg:h-[480px]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onPointerDown={(e) => { swipe.current = e.clientX }}
        onPointerUp={(e) => {
          if (swipe.current === null) return
          const dx = e.clientX - swipe.current
          swipe.current = null
          if (Math.abs(dx) > 50) go(dx < 0 ? i + 1 : i - 1)
        }}
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') go(i - 1); if (e.key === 'ArrowRight') go(i + 1) }}
      >
        {slides.map((s, k) => (
          <div
            key={s.kind === 'post' ? s.post.id : 'plans'}
            role="group"
            aria-roledescription="slide"
            aria-label={`${k + 1} of ${n}`}
            aria-hidden={k !== i}
            className={cn('absolute inset-0 transition-[opacity,visibility] duration-700', k === i ? 'visible opacity-100' : 'invisible opacity-0')}
          >
            {s.kind === 'post' ? <PostSlide post={s.post} active={k === i} onOpen={setOpen} /> : <PlansSlide plans={s.plans} active={k === i} />}
          </div>
        ))}

        {n > 1 && (
          <div className="absolute inset-x-0 bottom-0 z-10 flex gap-2 px-6 pb-5 sm:px-10 sm:pb-7">
            {slides.map((s, k) => (
              <button
                key={k}
                type="button"
                onClick={() => go(k)}
                aria-label={`Show offer ${k + 1}`}
                aria-current={k === i}
                className="group/dot relative h-8 flex-1 text-left sm:max-w-[200px]"
              >
                <span className="absolute inset-x-0 top-0 h-[3px] overflow-hidden rounded-full bg-white/25">
                  {k === i ? (
                    <span
                      key={i}
                      className="offer-progress block h-full rounded-full bg-gold-400"
                      style={{ animationDuration: SLIDE_MS + 'ms', animationPlayState: paused || open ? 'paused' : 'running' }}
                      onAnimationEnd={() => go(i + 1)}
                    />
                  ) : k < i ? <span className="block h-full bg-white/70" /> : null}
                </span>
                <span className={cn('mt-2.5 hidden truncate text-xs font-semibold transition md:block', k === i ? 'text-white' : 'text-white/50 group-hover/dot:text-white/80')}>
                  {s.kind === 'post' ? s.post.title : 'List your property'}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {open && <PostModal post={open} onClose={() => setOpen(null)} />}
    </section>
  )
}

function PostSlide({ post: p, active, onOpen }: { post: Post; active: boolean; onOpen: (p: Post) => void }) {
  return (
    <>
      {p.imageUrl ? (
        <img
          src={img(p.imageUrl, 1600)}
          alt=""
          draggable={false}
          className={cn('absolute inset-0 h-full w-full object-cover transition-transform duration-[7000ms] ease-out', active ? 'scale-[1.07]' : 'scale-100')}
        />
      ) : (
        <BrandBackdrop />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/55 to-ink-950/5 sm:bg-gradient-to-r sm:from-ink-950/95 sm:via-ink-950/60 sm:to-transparent" />
      <div className={cn('relative flex h-full max-w-xl flex-col justify-end px-6 pb-20 text-white transition duration-700 sm:justify-center sm:px-10 sm:pb-16 lg:px-14', active ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0')}>
        <div className="flex items-center gap-2.5 text-xs">
          {p.tag && <span className="rounded-full bg-gold-500 px-3 py-1 font-bold uppercase tracking-wider text-ink-950">{p.tag}</span>}
          <span className="text-white/70">{formatDate(p.createdAt)}</span>
        </div>
        <h3 className="mt-4 text-[28px] font-medium leading-[1.1] sm:text-[40px] lg:text-[46px]">{p.title}</h3>
        <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-white/80 sm:line-clamp-2 sm:text-base">{p.body}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <PostCta post={p} className="btn-gold" />
          <button type="button" onClick={() => onOpen(p)} className="btn rounded-full border border-white/40 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
            Read more
          </button>
        </div>
      </div>
    </>
  )
}

const TIER_CHIP: Record<string, string> = {
  BRONZE: 'from-[#b07a4f] to-[#7a4b2a]',
  SILVER: 'from-[#d9dde3] to-[#8e96a3]',
  GOLD: 'from-[#f1d68b] to-[#b8892d]',
  PLATINUM: 'from-[#e8ecf4] to-[#6f7c99]',
}

function PlansSlide({ plans, active }: { plans: Plan[]; active: boolean }) {
  const from = Math.min(...plans.map((p) => p.priceRupees))
  return (
    <>
      <BrandBackdrop />
      <div className={cn('relative grid h-full items-center gap-8 px-6 pb-20 pt-10 text-white transition duration-700 sm:px-10 sm:pb-16 lg:grid-cols-[1.1fr_1fr] lg:px-14', active ? 'opacity-100' : 'opacity-0')}>
        <div className="self-end sm:self-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gold-200 ring-1 ring-white/15">
            <Crown className="h-3.5 w-3.5" /> For property owners
          </span>
          <h3 className="mt-4 text-[28px] font-medium leading-[1.1] sm:text-[40px] lg:text-[46px]">
            Sell or rent out faster with <em className="not-italic text-gold-400">Prabha Landmarks</em>
          </h3>
          <p className="mt-3 max-w-md text-[15px] text-white/80 sm:text-base">
            Post your plot, home or office in minutes and reach serious buyers and tenants across Hyderabad. Plans from {rupees(from)}.
          </p>
          <Link to="/pricing" className="btn-gold mt-6">
            <Sparkles className="h-4 w-4" /> See plans <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="hidden gap-3 lg:grid">
          {plans.slice(0, 3).map((p) => (
            <div key={p.id} className="flex items-center gap-4 rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10 backdrop-blur">
              <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-sm font-bold text-ink-950 shadow', TIER_CHIP[p.tier])}>{p.name.charAt(0)}</span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{p.name}</p>
                <p className="text-xs text-white/60">{p.maxListings} listing{p.maxListings === 1 ? '' : 's'} · {p.durationDays} days</p>
              </div>
              <p className="text-lg font-semibold">{rupees(p.priceRupees)}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

/** Navy backdrop with soft gold light, for posts without a photo. */
function BrandBackdrop() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[radial-gradient(120%_90%_at_85%_10%,#233a73_0%,#0e1c3f_45%,#08122a_100%)]">
      <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-gold-500/25" />
      <div className="absolute -right-10 -top-10 h-52 w-52 rounded-full border border-gold-500/20" />
      <div className="absolute -bottom-32 right-1/4 h-72 w-72 rounded-full bg-gold-500/10 blur-3xl" />
    </div>
  )
}

function ArrowBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid h-11 w-11 place-items-center rounded-full border border-line bg-white text-ink-900 transition hover:border-ink-900 hover:bg-ink-900 hover:text-white">
      {children}
    </button>
  )
}

function PostModal({ post, onClose }: { post: Post; onClose: () => void }) {
  return (
    <Modal open onClose={onClose} size="lg" title={post.title}>
      {post.imageUrl && <img src={img(post.imageUrl, 1200)} alt="" className="aspect-[16/9] w-full object-cover" />}
      <div className="p-5 sm:p-7">
        <div className="flex items-center gap-2 text-xs text-muted">
          {post.tag && <span className="badge bg-gold-500 text-ink-950">{post.tag}</span>}
          {formatDate(post.createdAt)}
        </div>
        <div className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-ink-800">{post.body}</div>
        <PostCta post={post} className="btn-primary mt-6" onClick={onClose} />
      </div>
    </Modal>
  )
}

/** The post's button: same-site links stay in the app, others open in a new tab. */
function PostCta({ post, className, onClick }: { post: Post; className: string; onClick?: () => void }) {
  const label = post.ctaLabel || 'Explore properties'
  const href = post.ctaUrl || '/sales'
  const inner = <>{label} <ArrowRight className="h-4 w-4" /></>
  return href.startsWith('/')
    ? <Link to={href} onClick={onClick} className={cn('inline-flex items-center gap-1.5', className)}>{inner}</Link>
    : <a href={href} target="_blank" rel="noopener noreferrer" className={cn('inline-flex items-center gap-1.5', className)}>{inner}</a>
}

/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Megaphone } from 'lucide-react'
import { usePosts } from '../lib/queries'
import { formatDate, img } from '../lib/format'
import type { Post } from '../lib/types'
import { Modal, SmartImage } from './ui'

/** "Offers & updates" on the home page: the admin's latest posts. Hidden while there are none. */
export function OffersUpdates() {
  const { data } = usePosts()
  const [open, setOpen] = useState<Post | null>(null)
  const posts = data ?? []
  if (!posts.length) return null
  const [lead, ...rest] = posts

  return (
    <section className="container-x pt-14 sm:pt-20" aria-labelledby="offers-title">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow flex items-center gap-2"><Megaphone className="h-3.5 w-3.5" /> What's new</p>
          <h2 id="offers-title" className="mt-2 text-[26px] font-medium leading-tight sm:text-[34px]">Offers &amp; updates</h2>
        </div>
      </div>

      <div className="mt-7 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <PostCard post={lead} large onOpen={setOpen} />
        {rest.length > 0 && (
          <div className="grid content-start gap-4">
            {rest.slice(0, 3).map((p) => <PostCard key={p.id} post={p} onOpen={setOpen} />)}
          </div>
        )}
      </div>
      {rest.length > 3 && (
        <div className="-mx-4 mt-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 no-scrollbar sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
          {rest.slice(3).map((p) => (
            <div key={p.id} className="w-[80%] shrink-0 snap-start sm:w-[45%] lg:w-[31%]"><PostCard post={p} onOpen={setOpen} /></div>
          ))}
        </div>
      )}

      {open && (
        <Modal open onClose={() => setOpen(null)} size="lg" title={open.title}>
          {open.imageUrl && <img src={img(open.imageUrl, 1200)} alt="" className="aspect-[16/9] w-full object-cover" />}
          <div className="p-5 sm:p-7">
            <div className="flex items-center gap-2 text-xs text-muted">
              {open.tag && <span className="badge bg-gold-500 text-ink-950">{open.tag}</span>}
              {formatDate(open.createdAt)}
            </div>
            <div className="mt-4 space-y-3 whitespace-pre-line text-[15px] leading-relaxed text-ink-800">{open.body}</div>
            <PostCta post={open} className="btn-primary mt-6" onClick={() => setOpen(null)} />
          </div>
        </Modal>
      )}
    </section>
  )
}

function PostCard({ post: p, large, onOpen }: { post: Post; large?: boolean; onOpen: (p: Post) => void }) {
  return (
    <article className={`group relative flex overflow-hidden rounded-2xl border border-line bg-white shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift ${large ? 'flex-col' : 'flex-row'}`}>
      {p.imageUrl && (
        <button type="button" onClick={() => onOpen(p)} className={`relative shrink-0 overflow-hidden bg-sand ${large ? 'aspect-[16/9] w-full' : 'aspect-square w-28 sm:w-36'}`} aria-label={p.title}>
          <SmartImage src={img(p.imageUrl, large ? 1100 : 400)} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]" />
          {large && p.tag && <span className="badge absolute left-4 top-4 bg-gold-500 text-ink-950 shadow-lift">{p.tag}</span>}
        </button>
      )}
      <div className={`flex min-w-0 flex-1 flex-col ${large ? 'p-6' : 'p-4'}`}>
        {(!large || !p.imageUrl) && p.tag && <span className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-700">{p.tag}</span>}
        <button type="button" onClick={() => onOpen(p)} className="text-left">
          <h3 className={`font-semibold leading-snug text-ink-900 group-hover:underline ${large ? 'text-xl sm:text-2xl' : 'line-clamp-2 text-[15px]'}`}>{p.title}</h3>
        </button>
        <p className={`mt-1.5 text-sm text-muted ${large ? 'line-clamp-3' : 'line-clamp-2'}`}>{p.body}</p>
        <div className="mt-auto flex items-center gap-3 pt-3">
          <PostCta post={p} className={large ? 'btn-primary btn-sm' : 'text-sm font-semibold text-ink-900 hover:text-gold-700'} />
          <span className="ml-auto text-xs text-muted">{formatDate(p.createdAt)}</span>
        </div>
      </div>
    </article>
  )
}

/** The post's button: same-site links stay in the app, others open in a new tab. */
function PostCta({ post, className, onClick }: { post: Post; className: string; onClick?: () => void }) {
  const label = post.ctaLabel || 'Explore properties'
  const href = post.ctaUrl || '/sales'
  const inner = <>{label} <ArrowRight className="h-4 w-4" /></>
  return href.startsWith('/')
    ? <Link to={href} onClick={onClick} className={`inline-flex items-center gap-1.5 ${className}`}>{inner}</Link>
    : <a href={href} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1.5 ${className}`}>{inner}</a>
}

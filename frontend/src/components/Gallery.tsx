/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Grid2x2, X } from 'lucide-react'
import type { PropertyImage } from '../lib/types'
import { cn, img } from '../lib/format'
import { SmartImage } from './ui'

export function Gallery({ images, title }: { images: PropertyImage[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const [mobileIdx, setMobileIdx] = useState(0)
  const scroller = useRef<HTMLDivElement>(null)
  const list = images.length ? images : [{ id: null, url: '/images/apartment-complex.webp', caption: null, cover: true }]

  return (
    <>
      {/* mobile: swipeable carousel */}
      <div className="relative -mx-4 sm:hidden">
        <div
          ref={scroller}
          className="flex snap-x snap-mandatory overflow-x-auto no-scrollbar"
          onScroll={(e) => {
            const el = e.currentTarget
            setMobileIdx(Math.round(el.scrollLeft / el.clientWidth))
          }}
        >
          {list.map((im, i) => (
            <button key={im.url} className="aspect-[4/3] w-full shrink-0 snap-center" onClick={() => setOpen(i)}>
              <SmartImage src={img(im.url, 900)} alt={im.caption ?? `${title} photo ${i + 1}`} className="h-full w-full object-cover" loading={i === 0 ? 'eager' : 'lazy'} />
            </button>
          ))}
        </div>
        <span className="absolute bottom-3 right-3 rounded-md bg-ink-950/70 px-2.5 py-1 text-xs font-semibold text-white">
          {mobileIdx + 1} / {list.length}
        </span>
      </div>

      {/* desktop: mosaic */}
      <div className="relative hidden sm:block">
      <div className="grid h-[460px] grid-cols-4 grid-rows-2 gap-3 lg:h-[540px]">
        {list.slice(0, 5).map((im, i) => (
          <button
            key={im.url}
            onClick={() => setOpen(i)}
            className={cn(
              'group relative overflow-hidden rounded-2xl',
              i === 0 ? 'col-span-2 row-span-2' : '',
              list.length === 1 && 'col-span-4',
            )}
          >
            <SmartImage
              src={img(im.url, i === 0 ? 1600 : 800)}
              alt={im.caption ?? `${title} photo ${i + 1}`}
              loading={i === 0 ? 'eager' : 'lazy'}
              className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]"
            />
            {i === 4 && list.length > 5 && (
              <span className="absolute inset-0 grid place-items-center bg-ink-950/55 font-display text-3xl text-white">
                +{list.length - 5}
              </span>
            )}
          </button>
        ))}
      </div>
        <button
          onClick={() => setOpen(0)}
          className="btn btn-sm absolute bottom-4 left-4 bg-white text-ink-900 shadow-lift hover:bg-ivory"
        >
          <Grid2x2 className="h-4 w-4" /> View all {list.length} photos
        </button>
      </div>

      {open !== null && <Lightbox images={list} start={open} title={title} onClose={() => setOpen(null)} />}
    </>
  )
}

function Lightbox({ images, start, title, onClose }: { images: PropertyImage[]; start: number; title: string; onClose: () => void }) {
  const [i, setI] = useState(start)
  const next = useCallback(() => setI((x) => (x + 1) % images.length), [images.length])
  const prev = useCallback(() => setI((x) => (x - 1 + images.length) % images.length), [images.length])
  const touch = useRef<number | null>(null)

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', h)
    const o = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', h)
      document.body.style.overflow = o
    }
  }, [next, prev, onClose])

  return createPortal(
    <div className="fixed inset-0 z-[90] flex flex-col bg-ink-950/97 text-white" role="dialog" aria-modal="true" aria-label={`${title} photos`}>
      <div className="flex items-center justify-between px-4 py-3 sm:px-6">
        <p className="line-clamp-1 text-sm font-semibold">{title}</p>
        <div className="flex items-center gap-4">
          <span className="text-sm text-white/60">
            {i + 1} / {images.length}
          </span>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-white/10" aria-label="Close gallery">
            <X className="h-6 w-6" />
          </button>
        </div>
      </div>
      <div
        className="relative flex flex-1 items-center justify-center px-2 sm:px-16"
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current == null) return
          const dx = e.changedTouches[0].clientX - touch.current
          if (Math.abs(dx) > 50) {
            if (dx < 0) next()
            else prev()
          }
          touch.current = null
        }}
      >
        <img key={images[i].url} src={img(images[i].url, 2000)} alt={images[i].caption ?? ''} className="max-h-[78vh] max-w-full animate-fade-up rounded-lg object-contain" />
        <button onClick={prev} className="absolute left-2 hidden rounded-full bg-white/10 p-3 hover:bg-white/20 sm:block" aria-label="Previous photo">
          <ChevronLeft className="h-6 w-6" />
        </button>
        <button onClick={next} className="absolute right-2 hidden rounded-full bg-white/10 p-3 hover:bg-white/20 sm:block" aria-label="Next photo">
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>
      <div className="flex justify-center gap-2 overflow-x-auto px-4 py-4 no-scrollbar">
        {images.map((im, k) => (
          <button
            key={im.url}
            onClick={() => setI(k)}
            className={cn('h-14 w-20 shrink-0 overflow-hidden rounded-md ring-2 transition', k === i ? 'ring-gold-400' : 'opacity-50 ring-transparent hover:opacity-90')}
          >
            <img src={img(im.url, 200)} alt="" className="h-full w-full object-cover" loading="lazy" />
          </button>
        ))}
      </div>
    </div>,
    document.body,
  )
}

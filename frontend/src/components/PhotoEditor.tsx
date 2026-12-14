/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useEffect, useRef, useState } from 'react'
import { Crop, Loader2, RotateCcw, RotateCw, SlidersHorizontal, Sparkles, Undo2 } from 'lucide-react'
import { Modal } from './ui'
import { cn } from '../lib/format'
import { autoEnhance, loadBitmap, NO_ADJUST, NO_EDIT, render, toJpeg, type Adjust, type Edit } from '../lib/photoEdit'

const ASPECTS: { label: string; value: number | null; hint?: string }[] = [
  { label: 'Original', value: null },
  { label: '4:3', value: 4 / 3, hint: 'Best for listing cards' },
  { label: '16:9', value: 16 / 9, hint: 'Wide banners' },
  { label: '1:1', value: 1, hint: 'Square' },
]

const SLIDERS: { key: keyof Adjust; label: string; min: number; max: number }[] = [
  { key: 'brightness', label: 'Brightness', min: -50, max: 50 },
  { key: 'contrast', label: 'Contrast', min: -50, max: 50 },
  { key: 'saturation', label: 'Colour', min: -50, max: 50 },
  { key: 'warmth', label: 'Warmth', min: -30, max: 30 },
  { key: 'sharpness', label: 'Sharpness', min: 0, max: 100 },
]

/**
 * Edit a photo before it goes on the website: one-tap enhance, light and colour, rotate and crop.
 * onSave receives a high-quality JPEG (longest side up to maxSide px).
 */
export function PhotoEditor({ src, onClose, onSave, maxSide = 2000, title = 'Edit photo' }: {
  src: Blob | string
  onClose: () => void
  onSave: (jpeg: Blob) => Promise<void> | void
  maxSide?: number
  title?: string
}) {
  const [bmp, setBmp] = useState<ImageBitmap | null>(null)
  const [error, setError] = useState('')
  const [edit, setEdit] = useState<Edit>(NO_EDIT)
  const [tab, setTab] = useState<'adjust' | 'crop'>('adjust')
  const [compare, setCompare] = useState(false)
  const [saving, setSaving] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null)

  useEffect(() => {
    let alive = true
    loadBitmap(src).then((b) => alive && setBmp(b)).catch(() => alive && setError('This photo could not be opened for editing.'))
    return () => { alive = false }
  }, [src])

  // redraw the preview after each change, at most once per frame
  useEffect(() => {
    if (!bmp || !box.current) return
    const id = requestAnimationFrame(() => {
      const canvas = render(bmp, compare ? { ...edit, adjust: NO_ADJUST } : edit, 1100)
      canvas.className = 'mx-auto block max-h-[52dvh] w-auto max-w-full rounded-lg shadow-card select-none'
      box.current?.replaceChildren(canvas)
    })
    return () => cancelAnimationFrame(id)
  }, [bmp, edit, compare])

  const setAdjust = (k: keyof Adjust, v: number) => setEdit((e) => ({ ...e, adjust: { ...e.adjust, [k]: v } }))
  const rotate = (dir: 1 | -1) => setEdit((e) => ({ ...e, rotate: (((e.rotate + dir * 90) % 360) + 360) % 360 as Edit['rotate'], panX: 0, panY: 0 }))
  const cropping = edit.aspect !== null || edit.zoom > 1

  const save = async () => {
    if (!bmp) return
    setSaving(true)
    try {
      await onSave(await toJpeg(render(bmp, edit, maxSide), 0.9))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onClose} size="xl" title={title}>
      <div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[1fr_300px]">
        <div
          className={cn('relative grid min-h-[240px] place-items-center rounded-xl bg-[repeating-conic-gradient(#f3efe6_0_25%,#fff_0_50%)] bg-[length:20px_20px] p-3', cropping && 'cursor-grab active:cursor-grabbing')}
          style={{ touchAction: cropping ? 'none' : 'auto' }}
          onPointerDown={(e) => {
            if (!cropping) return
            ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
            drag.current = { x: e.clientX, y: e.clientY, panX: edit.panX, panY: edit.panY }
          }}
          onPointerMove={(e) => {
            const d = drag.current
            if (!d) return
            const r = e.currentTarget.getBoundingClientRect()
            const clamp = (v: number) => Math.max(-1, Math.min(1, v))
            setEdit((cur) => ({ ...cur, panX: clamp(d.panX - ((e.clientX - d.x) / r.width) * 2), panY: clamp(d.panY - ((e.clientY - d.y) / r.height) * 2) }))
          }}
          onPointerUp={() => { drag.current = null }}
        >
          {error ? (
            <p className="text-sm font-semibold text-red-700">{error}</p>
          ) : !bmp ? (
            <Loader2 className="h-6 w-6 animate-spin text-ink-700" />
          ) : (
            <div ref={box} className="w-full" />
          )}
          {bmp && (
            <button
              type="button"
              onPointerDown={(e) => { e.stopPropagation(); setCompare(true) }}
              onPointerUp={() => setCompare(false)}
              onPointerLeave={() => setCompare(false)}
              className="absolute bottom-4 left-4 rounded-full bg-ink-950/70 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur"
            >
              {compare ? 'Showing original' : 'Hold to compare'}
            </button>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <button
            type="button"
            disabled={!bmp}
            onClick={() => bmp && setEdit((e) => ({ ...e, adjust: autoEnhance(bmp, e) }))}
            className="btn-gold w-full justify-center"
          >
            <Sparkles className="h-4 w-4" /> Auto-enhance
          </button>

          <div className="grid grid-cols-2 rounded-xl bg-sand p-1 text-sm font-semibold" role="tablist">
            {([['adjust', 'Adjust', SlidersHorizontal], ['crop', 'Crop & rotate', Crop]] as const).map(([k, label, Icon]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={cn('flex items-center justify-center gap-1.5 rounded-lg py-2 transition', tab === k ? 'bg-white shadow-card' : 'text-muted')}>
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>

          {tab === 'adjust' ? (
            <div className="grid gap-3.5">
              {SLIDERS.map((s) => (
                <label key={s.key} className="grid gap-1 text-sm">
                  <span className="flex justify-between font-medium">
                    {s.label}
                    <span className="tabular-nums text-muted">{edit.adjust[s.key] > 0 && s.min < 0 ? '+' : ''}{edit.adjust[s.key]}</span>
                  </span>
                  <input type="range" min={s.min} max={s.max} value={edit.adjust[s.key]} className="w-full accent-ink-900"
                    onChange={(e) => setAdjust(s.key, Number(e.target.value))} />
                </label>
              ))}
              {(edit.adjust.black > 0 || edit.adjust.white < 255) && (
                <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">Auto light levels applied.</p>
              )}
            </div>
          ) : (
            <div className="grid gap-4">
              <div>
                <p className="mb-2 text-sm font-medium">Shape</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {ASPECTS.map((a) => (
                    <button key={a.label} type="button" title={a.hint} onClick={() => setEdit((e) => ({ ...e, aspect: a.value, panX: 0, panY: 0 }))}
                      className={cn('rounded-lg border px-1 py-2 text-xs font-semibold transition', edit.aspect === a.value ? 'border-ink-900 bg-ink-900 text-white' : 'border-line hover:border-ink-700')}>
                      {a.label}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-muted">4:3 matches the listing cards on the website.</p>
              </div>
              <label className="grid gap-1 text-sm">
                <span className="flex justify-between font-medium">Zoom <span className="tabular-nums text-muted">{edit.zoom.toFixed(1)}×</span></span>
                <input type="range" min={1} max={3} step={0.05} value={edit.zoom} className="w-full accent-ink-900"
                  onChange={(e) => setEdit((c) => ({ ...c, zoom: Number(e.target.value) }))} />
              </label>
              {cropping && <p className="text-xs text-muted">Drag the photo to choose what stays in the frame.</p>}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn-outline btn-sm justify-center" onClick={() => rotate(-1)}><RotateCcw className="h-4 w-4" /> Left</button>
                <button type="button" className="btn-outline btn-sm justify-center" onClick={() => rotate(1)}><RotateCw className="h-4 w-4" /> Right</button>
              </div>
            </div>
          )}

          <button type="button" className="btn-ghost btn-sm self-start" onClick={() => setEdit(NO_EDIT)}>
            <Undo2 className="h-4 w-4" /> Reset all
          </button>
        </div>
      </div>

      <div className="sticky bottom-0 flex justify-end gap-2 border-t border-line bg-white px-5 py-3.5 pb-[max(14px,env(safe-area-inset-bottom))] sm:px-6">
        <button type="button" className="btn-ghost flex-1 sm:flex-none" onClick={onClose}>Cancel</button>
        <button type="button" className="btn-primary flex-[2] sm:flex-none" disabled={!bmp || saving} onClick={save}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save photo
        </button>
      </div>
    </Modal>
  )
}

/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'

/*
 * Small, dependency-free SVG charts for the admin dashboard.
 * Palette (validated: CVD + contrast on white): Sales #2f5bd3, Rentals #b8862b.
 * Stages use one navy hue light→dark (sequential); listing states use status colours with labels.
 */
export const C = {
  sales: '#2f5bd3',
  rentals: '#b8862b',
  general: '#8a90a6',
  stages: ['#b9c4de', '#7c8fc0', '#3f5797', '#14244f'],
  published: '#1f8a4c',
  draft: '#d99a1e',
  unpublished: '#9aa1b2',
  bar: '#3f5797',
  grid: '#eee9df',
  axis: '#8a90a6',
}

/** Width of an element, kept up to date. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

function Tip({ x, y, children, width }: { x: number; y: number; children: ReactNode; width: number }) {
  const left = Math.min(Math.max(x, 80), Math.max(80, width - 80))
  return (
    <div
      className="pointer-events-none absolute z-10 min-w-[140px] -translate-x-1/2 -translate-y-full rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-lift"
      style={{ left, top: y - 10 }}
    >
      {children}
    </div>
  )
}

export function Legend({ items }: { items: { label: string; color: string; value?: ReactNode }[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-800">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: i.color }} />
          {i.label}
          {i.value != null && <b className="font-semibold">{i.value}</b>}
        </span>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ trend */

export interface Series {
  key: string
  label: string
  color: string
  values: number[]
}

/** Multi-line trend with a soft area under each line and a crosshair tooltip listing every series. */
export function TrendChart({ dates, series, height = 240 }: { dates: string[]; series: Series[]; height?: number }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const pad = { l: 34, r: 12, t: 14, b: 26 }
  const w = Math.max(width, 280)
  const iw = w - pad.l - pad.r
  const ih = height - pad.t - pad.b
  const max = Math.max(4, ...series.flatMap((s) => s.values))
  const step = niceStep(max)
  const top = Math.ceil(max / step) * step
  const x = (i: number) => pad.l + (dates.length <= 1 ? iw / 2 : (i / (dates.length - 1)) * iw)
  const y = (v: number) => pad.t + ih - (v / top) * ih
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)

  function move(e: React.PointerEvent<SVGRectElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * iw
    setHover(Math.min(dates.length - 1, Math.max(0, Math.round((px / iw) * (dates.length - 1)))))
  }

  const labelEvery = Math.max(1, Math.ceil(dates.length / Math.max(2, Math.floor((w - pad.l - pad.r) / 56))))
  return (
    <div ref={ref} className="relative">
      <svg width={w} height={height} role="img" aria-label={`Trend: ${series.map((s) => s.label).join(', ')}`} className="block">
        <defs>
          {series.map((s) => (
            <linearGradient key={s.key} id={`g-${s.key}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.18" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke={C.grid} />
            <text x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="10.5" fill={C.axis}>{t}</text>
          </g>
        ))}
        {dates.map((d, i) =>
          (i % labelEvery === 0 && dates.length - 1 - i >= labelEvery) || i === dates.length - 1 ? (
            <text key={d} x={x(i)} y={height - 8} textAnchor={i === dates.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'} fontSize="10.5" fill={C.axis}>{shortDate(d)}</text>
          ) : null,
        )}
        {series.map((s) => {
          const line = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join('')
          return (
            <g key={s.key}>
              <path d={`${line}L${x(s.values.length - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill={`url(#g-${s.key})`} />
              <path d={line} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            </g>
          )
        })}
        {hover != null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke={C.axis} strokeDasharray="3 3" />
            {series.map((s) => (
              <circle key={s.key} cx={x(hover)} cy={y(s.values[hover])} r="4.5" fill={s.color} stroke="#fff" strokeWidth="2" />
            ))}
          </g>
        )}
        <rect
          x={pad.l}
          y={pad.t}
          width={iw}
          height={ih}
          fill="transparent"
          onPointerMove={move}
          onPointerLeave={() => setHover(null)}
        />
      </svg>
      {hover != null && (
        <Tip x={x(hover)} y={Math.min(...series.map((s) => y(s.values[hover])))} width={w}>
          <p className="mb-1 font-semibold text-ink-900">{longDate(dates[hover])}</p>
          {series.map((s) => (
            <p key={s.key} className="flex items-center justify-between gap-4 text-ink-800">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: s.color }} /> {s.label}
              </span>
              <b>{s.values[hover]}</b>
            </p>
          ))}
        </Tip>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ donut */

export function Donut({
  slices,
  colors,
  centerLabel,
  size = 190,
}: {
  slices: { key: string; label: string; value: number }[]
  colors: string[]
  centerLabel: string
  size?: number
}) {
  const [hover, setHover] = useState<number | null>(null)
  const total = slices.reduce((a, s) => a + s.value, 0)
  const r = size / 2 - 6
  const inner = r * 0.64
  const gap = total > 0 && slices.filter((s) => s.value > 0).length > 1 ? 0.025 : 0
  let a0 = -Math.PI / 2
  const arcs = slices.map((s, i) => {
    const sweep = total ? (s.value / total) * Math.PI * 2 : 0
    const start = a0 + gap / 2
    const end = a0 + sweep - gap / 2
    a0 += sweep
    // a single slice covering the whole ring: draw it as two halves (one arc cannot close on itself)
    const full = total > 0 && s.value === total
    const d = full
      ? arc(size / 2, size / 2, r, inner, -Math.PI / 2, Math.PI / 2) + arc(size / 2, size / 2, r, inner, Math.PI / 2, (3 * Math.PI) / 2)
      : sweep > gap
        ? arc(size / 2, size / 2, r, inner, start, end)
        : ''
    return { ...s, i, d }
  })
  const shown = hover != null ? slices[hover] : null

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <svg width={size} height={size} role="img" aria-label={`${centerLabel}: ${slices.map((s) => `${s.label} ${s.value}`).join(', ')}`} className="shrink-0">
        <circle cx={size / 2} cy={size / 2} r={(r + inner) / 2} fill="none" stroke={C.grid} strokeWidth={r - inner} />
        {arcs.map((a) =>
          a.d ? (
            <path
              key={a.key}
              d={a.d}
              fill={colors[a.i]}
              opacity={hover == null || hover === a.i ? 1 : 0.35}
              className="cursor-pointer transition-opacity"
              onPointerEnter={() => setHover(a.i)}
              onPointerLeave={() => setHover(null)}
            />
          ) : null,
        )}
        <text x={size / 2} y={size / 2 - 4} textAnchor="middle" fontSize="28" fontWeight="600" fill="#0e1c3f" fontFamily="Fraunces, serif">
          {shown ? shown.value : total}
        </text>
        <text x={size / 2} y={size / 2 + 18} textAnchor="middle" fontSize="11" fill={C.axis}>
          {shown ? shown.label : centerLabel}
        </text>
      </svg>
      <ul className="w-full space-y-2.5">
        {slices.map((s, i) => (
          <li
            key={s.key}
            className="flex items-center gap-2.5 text-sm"
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
          >
            <span className="h-3 w-3 shrink-0 rounded" style={{ background: colors[i] }} />
            <span className="flex-1 text-ink-800">{s.label}</span>
            <b className="tabular-nums">{s.value}</b>
            <span className="w-10 text-right text-xs tabular-nums text-muted">{total ? Math.round((s.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ------------------------------------------------------- stacked status bars */

export function StackedBars({
  rows,
  parts,
}: {
  rows: { label: string; values: number[] }[]
  parts: { label: string; color: string }[]
}) {
  const [hover, setHover] = useState<string | null>(null)
  const max = Math.max(1, ...rows.map((r) => r.values.reduce((a, b) => a + b, 0)))
  return (
    <div className="space-y-5">
      {rows.map((r) => {
        const total = r.values.reduce((a, b) => a + b, 0)
        return (
          <div key={r.label}>
            <div className="mb-1.5 flex items-baseline justify-between text-sm">
              <span className="font-semibold">{r.label}</span>
              <span className="text-xs text-muted"><b className="text-sm text-ink-900">{total}</b> listings</span>
            </div>
            <div className="flex h-7 gap-[2px] overflow-hidden rounded-md bg-sand" style={{ width: `${Math.max(8, (total / max) * 100)}%` }}>
              {r.values.map((v, i) =>
                v > 0 ? (
                  <div
                    key={i}
                    className="relative flex items-center justify-center text-[11px] font-bold text-white transition-opacity"
                    style={{ flex: v, background: parts[i].color, opacity: hover && hover !== `${r.label}-${i}` ? 0.45 : 1 }}
                    onPointerEnter={() => setHover(`${r.label}-${i}`)}
                    onPointerLeave={() => setHover(null)}
                    title={`${r.label} · ${parts[i].label}: ${v}`}
                  >
                    {v / Math.max(1, total) > 0.12 && v}
                  </div>
                ) : null,
              )}
            </div>
          </div>
        )
      })}
      <Legend items={parts} />
    </div>
  )
}

/* ------------------------------------------------------- horizontal bar list */

export function BarList({ items, color = C.bar, unit = '' }: { items: { label: string; value: number; sub?: string }[]; color?: string; unit?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  if (!items.length) return <p className="py-8 text-center text-sm text-muted">No data yet.</p>
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.label} className="group" title={`${i.label}: ${i.value}${unit}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium text-ink-800">{i.label}{i.sub && <span className="ml-1.5 text-xs text-muted">{i.sub}</span>}</span>
            <b className="tabular-nums">{i.value}{unit}</b>
          </div>
          <div className="h-2 rounded-full bg-sand">
            <div className="h-full rounded-full transition-all duration-700 group-hover:brightness-110" style={{ width: `${(i.value / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

/* ---------------------------------------------------------------- sparkline */

export function Sparkline({ values, color, height = 36 }: { values: number[]; color: string; height?: number }) {
  const w = 120
  const max = Math.max(1, ...values)
  const pts = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * w},${height - 3 - (v / max) * (height - 6)}`)
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="h-9 w-full" aria-hidden>
      <polyline points={`0,${height} ${pts.join(' ')} ${w},${height}`} fill={color} opacity="0.12" />
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  )
}

/* ----------------------------------------------------------------- helpers */

function arc(cx: number, cy: number, r: number, ri: number, a0: number, a1: number) {
  const large = a1 - a0 > Math.PI ? 1 : 0
  const p = (rad: number, a: number) => `${cx + rad * Math.cos(a)},${cy + rad * Math.sin(a)}`
  return `M${p(r, a0)}A${r},${r} 0 ${large} 1 ${p(r, a1)}L${p(ri, a1)}A${ri},${ri} 0 ${large} 0 ${p(ri, a0)}Z`
}

function niceStep(max: number) {
  const raw = max / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const n = raw / mag
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag
}

function shortDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

function longDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}

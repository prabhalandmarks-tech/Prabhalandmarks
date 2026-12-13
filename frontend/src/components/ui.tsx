/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useEffect, useRef, useState, type ReactNode, type ImgHTMLAttributes } from 'react'
import { createPortal } from 'react-dom'
import { Loader2, X, SearchX, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../lib/format'

/* ------------------------------------------------------------------ Modal */

export function Modal({
  open,
  onClose,
  children,
  title,
  size = 'md',
  labelledBy,
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  title?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  labelledBy?: string
}) {
  useLockBody(open)
  useEscape(open, onClose)
  if (!open) return null
  const width = { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl', xl: 'sm:max-w-4xl' }[size]
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-ink-950/55 backdrop-blur-[2px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={cn(
          'relative max-h-[92dvh] w-full animate-fade-up overflow-y-auto rounded-t-3xl bg-white shadow-lift sm:rounded-2xl',
          width,
        )}
      >
        {title && (
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white px-6 py-4">
            <h2 id={labelledBy} className="text-lg font-semibold">
              {title}
            </h2>
            <button onClick={onClose} className="rounded-full p-1.5 text-muted hover:bg-sand hover:text-ink-900" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  )
}

/* ----------------------------------------------------------------- Drawer */

export function Drawer({
  open,
  onClose,
  children,
  side = 'right',
  title,
  footer,
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  side?: 'left' | 'right'
  title?: ReactNode
  footer?: ReactNode
}) {
  useLockBody(open)
  useEscape(open, onClose)
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[70]">
      <div className="absolute inset-0 bg-ink-950/50" onClick={onClose} />
      <aside
        className={cn(
          'absolute top-0 flex h-full w-[88%] max-w-sm flex-col bg-white shadow-lift',
          side === 'right' ? 'right-0 animate-slide-in' : 'left-0 animate-fade-up',
        )}
      >
        {title && (
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="text-base font-semibold">{title}</div>
            <button onClick={onClose} className="rounded-full p-1.5 text-muted hover:bg-sand" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="border-t border-line p-4">{footer}</div>}
      </aside>
    </div>,
    document.body,
  )
}

function useLockBody(lock: boolean) {
  useEffect(() => {
    if (!lock) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [lock])
}

function useEscape(active: boolean, fn: () => void) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    if (!active) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && ref.current()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [active])
}

/* ---------------------------------------------------------------- Confirm */

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = 'Confirm',
  danger,
  busy,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  body?: ReactNode
  confirmLabel?: string
  danger?: boolean
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Modal open={open} onClose={onClose} size="sm">
      <div className="p-6">
        <h3 className="text-xl">{title}</h3>
        {body && <div className="mt-2 text-sm text-muted">{body}</div>}
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button className={danger ? 'btn-danger' : 'btn-primary'} onClick={onConfirm} disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------ Small parts */

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('h-5 w-5 animate-spin text-ink-700', className)} />
}

export function EmptyState({
  title,
  body,
  action,
  icon,
}: {
  title: string
  body?: string
  action?: ReactNode
  icon?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-white/60 px-6 py-14 text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-sand text-gold-600">
        {icon ?? <SearchX className="h-6 w-6" />}
      </div>
      <h3 className="text-xl">{title}</h3>
      {body && <p className="mt-1.5 max-w-md text-sm text-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
      <p className="font-semibold text-red-800">We couldn't load this</p>
      <p className="mt-1 text-sm text-red-700/80">{message}</p>
      {onRetry && (
        <button className="btn-outline btn-sm mt-4" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}

export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null
  const pages: (number | '…')[] = []
  for (let i = 0; i < totalPages; i++) {
    if (i === 0 || i === totalPages - 1 || Math.abs(i - page) <= 1) pages.push(i)
    else if (pages[pages.length - 1] !== '…') pages.push('…')
  }
  return (
    <nav className="flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button
        className="grid h-10 w-10 place-items-center rounded-lg border border-line bg-white disabled:opacity-40"
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pages.map((p, i) =>
        p === '…' ? (
          <span key={'e' + i} className="px-1 text-muted">
            …
          </span>
        ) : (
          <button
            key={p}
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={cn(
              'h-10 min-w-10 rounded-lg px-3 text-sm font-semibold',
              p === page ? 'bg-ink-900 text-white' : 'border border-line bg-white hover:border-ink-700',
            )}
          >
            {p + 1}
          </button>
        ),
      )}
      <button
        className="grid h-10 w-10 place-items-center rounded-lg border border-line bg-white disabled:opacity-40"
        disabled={page >= totalPages - 1}
        onClick={() => onChange(page + 1)}
        aria-label="Next page"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  )
}

/** Lazy image with a soft placeholder and graceful fallback. */
export function SmartImage({ className, src, alt, ...rest }: ImgHTMLAttributes<HTMLImageElement>) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  return (
    <img
      {...rest}
      alt={alt ?? ''}
      src={failed ? '/images/apartment-complex.webp' : src}
      loading={rest.loading ?? 'lazy'}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={cn('bg-sand transition-opacity duration-500', loaded ? 'opacity-100' : 'opacity-0', className)}
    />
  )
}

export function Field({
  label,
  error,
  hint,
  children,
  required,
  className,
}: {
  label: string
  error?: string
  hint?: string
  children: ReactNode
  required?: boolean
  className?: string
}) {
  return (
    <label className={cn('block', className)}>
      <span className="field-label">
        {label}
        {required && <span className="ml-0.5 text-gold-600">*</span>}
      </span>
      {children}
      {error ? <span className="field-error block">{error}</span> : hint ? <span className="field-hint block">{hint}</span> : null}
    </label>
  )
}

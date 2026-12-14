/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, EyeOff, ImagePlus, Loader2, Mail, Megaphone, Pencil, Plus, Trash2, Wand2, X } from 'lucide-react'
import { api, ApiError, errorMessage, uploadFiles } from '../lib/api'
import type { Post } from '../lib/types'
import { cn, formatDate, img, timeAgo } from '../lib/format'
import { ConfirmDialog, EmptyState, ErrorState, Field, Modal, Spinner } from '../components/ui'
import { PhotoEditor } from '../components/PhotoEditor'
import { useToast } from '../lib/toast'
import { PageHeader } from './shared'

const TAGS = ['Offer', 'New launch', 'Price drop', 'Event', 'Announcement']

/** Offers and updates: shown on the home page and, on request, emailed to all subscribed customers. */
export default function Marketing() {
  const qc = useQueryClient()
  const toast = useToast()
  const list = useQuery({
    queryKey: ['admin-posts'],
    queryFn: () => api<Post[]>('/api/admin/posts'),
    // keep the counts fresh while a campaign is going out
    refetchInterval: (q) => (q.state.data?.some((p) => p.sending) ? 3000 : false),
  })
  const audience = useQuery({ queryKey: ['admin-posts-audience'], queryFn: () => api<{ recipients: number }>('/api/admin/posts/audience') })
  const [editing, setEditing] = useState<Post | 'new' | null>(null)
  const [remove, setRemove] = useState<Post | null>(null)
  const [emailing, setEmailing] = useState<Post | null>(null)
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-posts'] })
    qc.invalidateQueries({ queryKey: ['posts'] })
  }

  const toggle = useMutation({
    mutationFn: (p: Post) => api<Post>(`/api/admin/posts/${p.id}`, { method: 'PUT', body: { ...p, published: !p.published } }),
    onSuccess: (p) => { refresh(); toast.success(p.published ? 'Post is on the website' : 'Post hidden', p.title) },
    onError: (e) => toast.error('Could not update', errorMessage(e)),
  })
  const del = useMutation({
    mutationFn: (p: Post) => api(`/api/admin/posts/${p.id}`, { method: 'DELETE' }),
    onSuccess: () => { refresh(); setRemove(null); toast.success('Post deleted', 'It and its photo were removed permanently.') },
    onError: (e) => toast.error('Could not delete', errorMessage(e)),
  })
  const send = useMutation({
    mutationFn: (p: Post) => api<{ recipients: number }>(`/api/admin/posts/${p.id}/send`, { method: 'POST' }),
    onSuccess: (r) => { refresh(); setEmailing(null); toast.success('Emails are going out', `Sending to ${r.recipients} customers. The counts update here.`) },
    onError: (e) => toast.error('Could not send', errorMessage(e)),
  })

  const recipients = audience.data?.recipients ?? 0

  return (
    <div>
      <PageHeader
        title="Marketing"
        sub="Post offers, new launches and news. Published posts appear on the home page under Offers & updates; you can also email them to your customers."
        actions={<button className="btn-primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> New post</button>}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Stat label="Posts on the website" value={list.data?.filter((p) => p.published).length ?? '–'} />
        <Stat label="Customers who get emails" value={audience.isLoading ? '–' : recipients} hint="Active customers with an email who haven't unsubscribed" />
        <Stat label="Emails sent (all posts)" value={list.data?.reduce((n, p) => n + p.emailSent, 0) ?? '–'} />
      </div>

      {list.isLoading ? (
        <div className="grid place-items-center py-20"><Spinner /></div>
      ) : list.error ? (
        <ErrorState message={errorMessage(list.error)} onRetry={() => list.refetch()} />
      ) : !list.data?.length ? (
        <EmptyState
          icon={<Megaphone className="h-7 w-7" />}
          title="No posts yet"
          body="Share an offer, a new project launch or a price drop. It shows on the home page straight away."
          action={<button className="btn-primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Create the first post</button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.data.map((p) => (
            <article key={p.id} className={cn('flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-white', p.published ? 'border-line' : 'border-dashed border-line opacity-75')}>
              <div className="relative aspect-[16/9] bg-sand">
                {p.imageUrl ? <img src={img(p.imageUrl, 700)} alt="" className="h-full w-full object-cover" /> : (
                  <div className="grid h-full place-items-center text-muted"><Megaphone className="h-8 w-8" /></div>
                )}
                <span className={cn('absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow', p.published ? 'bg-emerald-600 text-white' : 'bg-white text-muted')}>
                  {p.published ? 'On website' : 'Hidden'}
                </span>
                {p.tag && <span className="badge absolute left-3 top-3 bg-gold-500 text-ink-950">{p.tag}</span>}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="line-clamp-2 font-semibold">{p.title}</p>
                <p className="mt-1 line-clamp-3 flex-1 text-sm text-muted">{p.body}</p>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
                  <Mail className="h-3.5 w-3.5" />
                  {p.sending ? <span className="font-semibold text-gold-700">Sending emails…</span>
                    : p.emailedAt ? <>Emailed {timeAgo(p.emailedAt)} · {p.emailSent} sent{p.emailFailed ? `, ${p.emailFailed} failed` : ''}</>
                    : 'Not emailed yet'}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                  <span className="text-xs text-muted">{formatDate(p.createdAt)}</span>
                  <div className="flex gap-1">
                    <IconBtn label="Email to customers" onClick={() => setEmailing(p)} disabled={!p.published || p.sending}><Mail className="h-4 w-4" /></IconBtn>
                    <IconBtn label={p.published ? 'Hide from website' : 'Show on website'} onClick={() => toggle.mutate(p)}>
                      {p.published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </IconBtn>
                    <IconBtn label="Edit" onClick={() => setEditing(p)}><Pencil className="h-4 w-4" /></IconBtn>
                    <IconBtn label="Delete" onClick={() => setRemove(p)} danger><Trash2 className="h-4 w-4" /></IconBtn>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing && <PostForm post={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={refresh} />}
      <ConfirmDialog
        open={!!remove}
        title="Delete this post permanently?"
        body={<><b>{remove?.title}</b> and its photo are removed from the website and the database. This cannot be undone. To take it down for now, hide it instead.</>}
        confirmLabel="Delete permanently"
        danger
        busy={del.isPending}
        onConfirm={() => remove && del.mutate(remove)}
        onClose={() => setRemove(null)}
      />
      <ConfirmDialog
        open={!!emailing}
        title={`Email this post to ${recipients} customer${recipients === 1 ? '' : 's'}?`}
        body={<>
          <b>{emailing?.title}</b> goes to every active customer with an email address who hasn't unsubscribed. Each email has an unsubscribe link.
          {emailing?.emailedAt && <span className="mt-2 block font-semibold text-amber-700">This post was already emailed {timeAgo(emailing.emailedAt)}; customers will get it again.</span>}
          {recipients > 280 && <span className="mt-2 block text-amber-700">The free Brevo plan sends 300 emails a day; emails beyond that will fail.</span>}
        </>}
        confirmLabel="Send emails"
        busy={send.isPending}
        onConfirm={() => emailing && send.mutate(emailing)}
        onClose={() => setEmailing(null)}
      />
    </div>
  )
}

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white px-5 py-4" title={hint}>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  )
}

function IconBtn({ label, onClick, children, danger, disabled }: { label: string; onClick: () => void; children: React.ReactNode; danger?: boolean; disabled?: boolean }) {
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick} disabled={disabled}
      className={cn('grid h-9 w-9 place-items-center rounded-lg text-ink-700 transition hover:bg-sand disabled:opacity-30', danger && 'hover:bg-red-50 hover:text-red-700')}>
      {children}
    </button>
  )
}

type Form = { title: string; body: string; imageUrl: string; ctaLabel: string; ctaUrl: string; tag: string; published: boolean }

function PostForm({ post, onClose, onSaved }: { post: Post | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast()
  const file = useRef<HTMLInputElement>(null)
  const [f, setF] = useState<Form>({
    title: post?.title ?? '', body: post?.body ?? '', imageUrl: post?.imageUrl ?? '',
    ctaLabel: post?.ctaLabel ?? '', ctaUrl: post?.ctaUrl ?? '', tag: post?.tag ?? '', published: post?.published ?? true,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pick, setPick] = useState<Blob | string | null>(null)
  const [uploading, setUploading] = useState(false)
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }))

  const save = useMutation({
    mutationFn: () => post
      ? api<Post>(`/api/admin/posts/${post.id}`, { method: 'PUT', body: f })
      : api<Post>('/api/admin/posts', { method: 'POST', body: f }),
    onSuccess: (p) => { onSaved(); onClose(); toast.success(post ? 'Post updated' : 'Post created', p.published ? 'It is live on the home page.' : 'It is hidden until you show it.') },
    onError: (e) => {
      if (e instanceof ApiError && e.fields) setErrors(e.fields as Record<string, string>)
      toast.error('Could not save', errorMessage(e))
    },
  })
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!f.title.trim()) errs.title = 'Enter a headline'
    if (f.body.trim().length < 10) errs.body = 'Write at least 10 characters'
    if (f.ctaUrl && !/^(\/|https?:\/\/)/.test(f.ctaUrl.trim())) errs.ctaUrl = 'Use a link starting with / or https://'
    setErrors(errs)
    if (!Object.keys(errs).length) save.mutate()
  }

  return (
    <Modal open onClose={onClose} size="lg" title={post ? 'Edit post' : 'New post'}>
      <form onSubmit={submit} className="grid gap-4 px-5 pt-5 sm:grid-cols-2 sm:px-6 sm:pt-6">
        <div className="sm:col-span-2">
          <p className="mb-1.5 text-sm font-medium">Photo <span className="font-normal text-muted">(wide photos look best)</span></p>
          {f.imageUrl ? (
            <div className="relative overflow-hidden rounded-xl border border-line">
              <img src={img(f.imageUrl, 900)} alt="" className="aspect-[16/9] w-full object-cover" />
              <div className="absolute right-2 top-2 flex gap-1.5">
                <button type="button" className="btn-light btn-sm" onClick={() => setPick(f.imageUrl)}><Wand2 className="h-4 w-4" /> Edit</button>
                <button type="button" className="btn-light btn-sm" onClick={() => setF((p) => ({ ...p, imageUrl: '' }))} aria-label="Remove photo"><X className="h-4 w-4" /></button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => file.current?.click()} disabled={uploading}
              className="flex aspect-[16/6] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-ivory text-sm font-semibold text-ink-800 transition hover:border-gold-500">
              {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6 text-gold-600" />}
              {uploading ? 'Uploading…' : 'Choose a photo'}
            </button>
          )}
          <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
            onChange={(e) => { const x = e.target.files?.[0]; if (x) setPick(x); e.target.value = '' }} />
        </div>
        <Field label="Headline" required className="sm:col-span-2" error={errors.title}>
          <input className="input" value={f.title} onChange={set('title')} maxLength={140} placeholder="Zero brokerage on villas this Diwali" />
        </Field>
        <Field label="Message" required className="sm:col-span-2" error={errors.body} hint="Leave an empty line between paragraphs.">
          <textarea className="input" rows={5} value={f.body} onChange={set('body')} maxLength={4000} />
        </Field>
        <Field label="Label" error={errors.tag}>
          <select className="input" value={f.tag} onChange={set('tag')}>
            <option value="">None</option>
            {TAGS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Button text" error={errors.ctaLabel}>
          <input className="input" value={f.ctaLabel} onChange={set('ctaLabel')} maxLength={40} placeholder="See villas" />
        </Field>
        <Field label="Button link" className="sm:col-span-2" error={errors.ctaUrl} hint="A page on this site like /sales or /property/PLS1021, or a full https:// link.">
          <input className="input" value={f.ctaUrl} onChange={set('ctaUrl')} maxLength={500} placeholder="/sales" />
        </Field>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" className="h-4 w-4 accent-ink-900" checked={f.published} onChange={(e) => setF((p) => ({ ...p, published: e.target.checked }))} />
          Show on the website
        </label>
        <div className="sticky bottom-0 -mx-5 mt-2 flex justify-end gap-2 border-t border-line bg-white px-5 py-3.5 pb-[max(14px,env(safe-area-inset-bottom))] sm:col-span-2 sm:-mx-6 sm:px-6">
          <button type="button" className="btn-ghost flex-1 sm:flex-none" onClick={onClose}>Cancel</button>
          <button className="btn-primary flex-[2] sm:flex-none" disabled={save.isPending || uploading}>
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {post ? 'Save changes' : 'Publish post'}
          </button>
        </div>
      </form>

      {pick && (
        <PhotoEditor
          src={pick}
          title="Edit post photo"
          onClose={() => setPick(null)}
          onSave={async (jpeg) => {
            setUploading(true)
            try {
              const form = new FormData()
              form.append('files', jpeg, 'post.jpg')
              const [res] = await uploadFiles<{ url: string }[]>('/api/admin/uploads', form)
              setF((p) => ({ ...p, imageUrl: res.url }))
              setPick(null)
            } catch (e) {
              toast.error('Could not upload the photo', errorMessage(e))
            } finally {
              setUploading(false)
            }
          }}
        />
      )}
    </Modal>
  )
}

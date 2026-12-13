/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react'
import { api, ApiError, errorMessage } from '../lib/api'
import { ErrorState, Field, Spinner } from '../components/ui'
import { useToast } from '../lib/toast'
import { PageHeader, Panel } from './shared'

type S = Record<string, string>

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Settings() {
  const qc = useQueryClient()
  const toast = useToast()
  const query = useQuery({ queryKey: ['admin', 'settings'], queryFn: () => api<Record<string, string | boolean>>('/api/admin/settings') })
  const [form, setForm] = useState<S>({})
  const [errors, setErrors] = useState<S>({})

  useEffect(() => {
    if (!query.data) return
    const f: S = {}
    for (const [k, v] of Object.entries(query.data)) if (!k.startsWith('_')) f[k] = String(v ?? '')
    setForm(f)
  }, [query.data])

  const save = useMutation({
    mutationFn: () => api<S>('/api/admin/settings', { method: 'PUT', body: form }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'settings'] })
      qc.invalidateQueries({ queryKey: ['meta'] })
      toast.success('Settings saved', 'The website now shows the updated contact details.')
    },
    onError: (e) => toast.error('Could not save', errorMessage(e)),
  })

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const er: S = {}
    if (!EMAIL_RE.test(form.notification_email ?? '')) er.notification_email = 'Enter a valid email address'
    if (form.contact_email && !EMAIL_RE.test(form.contact_email)) er.contact_email = 'Enter a valid email address'
    if (form.whatsapp_number && !/^\d{10,15}$/.test(form.whatsapp_number)) er.whatsapp_number = 'Digits only, with country code (e.g. 919876543210)'
    for (const k of ['instagram_url', 'facebook_url', 'youtube_url']) {
      if (form[k] && !/^https:\/\/\S+$/.test(form[k])) er[k] = 'Must start with https://'
    }
    if (form.announcement_link && !/^(https:\/\/|\/)\S*$/.test(form.announcement_link)) er.announcement_link = 'Start with / or https://'
    setErrors(er)
    if (Object.keys(er).length === 0) save.mutate()
  }

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))

  if (query.isLoading) return <div className="grid h-64 place-items-center"><Spinner className="h-7 w-7" /></div>
  if (query.error) return <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />
  const emailOk = query.data?._emailConfigured === true

  return (
    <div className="max-w-3xl">
    <form onSubmit={submit}>
      <PageHeader
        title="Settings"
        sub="Notification routing and the contact details shown across the website."
        actions={
          <button className="btn-primary" disabled={save.isPending}>
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save settings
          </button>
        }
      />

      <div className={emailOk ? 'mb-6 flex gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800' : 'mb-6 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900'}>
        {emailOk ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : <AlertTriangle className="h-5 w-5 shrink-0" />}
        <p>
          {emailOk ? (
            <>Email delivery is configured. Every new enquiry is emailed to the notification address below.</>
          ) : (
            <>
              <b>Email delivery is not configured on the server.</b> Enquiries are still saved and shown here, but no email is sent. Set <code>SMTP_HOST</code>, <code>SMTP_USERNAME</code> and <code>SMTP_PASSWORD</code> on the backend (see README) and restart it.
            </>
          )}
        </p>
      </div>

      <div className="space-y-6">
        <Panel title="Enquiry notifications">
          <div className="grid gap-5 p-5">
            <Field label="Send new enquiry alerts to" required error={errors.notification_email} hint="The Super Admin inbox that receives every enquiry.">
              <input className="input" type="email" value={form.notification_email ?? ''} onChange={set('notification_email')} />
            </Field>
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-4">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-[#0e1c3f]"
                checked={form.customer_confirmation_email === 'true'}
                onChange={(e) => setForm((f) => ({ ...f, customer_confirmation_email: String(e.target.checked) }))}
              />
              <span>
                <span className="block text-sm font-semibold">Send customers a confirmation email</span>
                <span className="block text-xs text-muted">A short "we've received your interest" email with the property details.</span>
              </span>
            </label>
          </div>
        </Panel>

        <Panel title="Customer sign-in">
          <div className="p-5">
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-4">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-[#0e1c3f]"
                checked={form.otp_required === 'true'}
                onChange={(e) => setForm((f) => ({ ...f, otp_required: String(e.target.checked) }))}
              />
              <span>
                <span className="block text-sm font-semibold">Verify mobile number with SMS OTP</span>
                <span className="block text-xs text-muted">
                  Off: customers sign in with mobile number + email (new customers also give their name).
                  On: customers also enter a one-time code sent by SMS. Turn on only after MSG91 SMS is configured on the server.
                </span>
              </span>
            </label>
          </div>
        </Panel>

        <Panel title="Public contact details">
          <div className="grid gap-5 p-5 sm:grid-cols-2">
            <Field label="Phone number" hint="Shown in the header, footer and property pages">
              <input className="input" value={form.contact_phone ?? ''} onChange={set('contact_phone')} placeholder="+91 98765 43210" />
            </Field>
            <Field label="WhatsApp number" error={errors.whatsapp_number} hint="Digits with country code, used for the WhatsApp button">
              <input className="input" inputMode="numeric" value={form.whatsapp_number ?? ''} onChange={set('whatsapp_number')} placeholder="919876543210" />
            </Field>
            <Field label="Public email" error={errors.contact_email}>
              <input className="input" type="email" value={form.contact_email ?? ''} onChange={set('contact_email')} />
            </Field>
            <Field label="Office hours">
              <input className="input" value={form.office_hours ?? ''} onChange={set('office_hours')} placeholder="Mon–Sat, 9:30 AM – 7:00 PM" />
            </Field>
            <Field label="Office address" className="sm:col-span-2">
              <textarea className="input" rows={3} value={form.office_address ?? ''} onChange={set('office_address')} />
            </Field>
            <Field label="Agency RERA registration number" className="sm:col-span-2" hint="Shown in the website footer. Required by TG-RERA for registered agents.">
              <input className="input" value={form.rera_number ?? ''} onChange={set('rera_number')} placeholder="e.g. A02500001234" />
            </Field>
          </div>
        </Panel>

        <Panel title="Social media">
          <div className="grid gap-5 p-5 sm:grid-cols-3">
            {(['instagram_url', 'facebook_url', 'youtube_url'] as const).map((k) => (
              <Field key={k} label={k === 'instagram_url' ? 'Instagram' : k === 'facebook_url' ? 'Facebook' : 'YouTube'} error={errors[k]}>
                <input className="input" type="url" value={form[k] ?? ''} onChange={set(k)} placeholder="https://" />
              </Field>
            ))}
          </div>
          <p className="px-5 pb-5 text-xs text-muted">Icons appear in the website footer only for the links you fill in.</p>
        </Panel>

        <Panel title="Announcement bar">
          <div className="grid gap-5 p-5">
            <Field label="Message" hint="A thin strip above the website header. Leave empty to hide it. Visitors can dismiss it.">
              <input className="input" maxLength={140} value={form.announcement_text ?? ''} onChange={set('announcement_text')} placeholder="New launch: 3 BHK villas in Kokapet — site visits open this weekend" />
            </Field>
            <Field label="Link (optional)" error={errors.announcement_link} hint="A page on this site such as /sales?location=Kokapet, or a full https:// link.">
              <input className="input" value={form.announcement_link ?? ''} onChange={set('announcement_link')} placeholder="/sales?location=Kokapet" />
            </Field>
          </div>
        </Panel>
      </div>
    </form>
    <ChangePassword />
    </div>
  )
}

export function ChangePassword() {
  const toast = useToast()
  const [cur, setCur] = useState('')
  const [pwd, setPwd] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState<S>({})

  useEffect(() => {
    if (location.hash === '#password') document.getElementById('password')?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  const save = useMutation({
    mutationFn: () => api<void>('/api/admin/account/password', { method: 'PUT', body: { currentPassword: cur, newPassword: pwd } }),
    onSuccess: () => {
      setCur('')
      setPwd('')
      setConfirm('')
      toast.success('Password changed', 'Use the new password next time you sign in.')
    },
    onError: (e) => {
      if (e instanceof ApiError && e.code === 'WRONG_PASSWORD') setErrors({ cur: e.message })
      else toast.error('Could not change password', errorMessage(e))
    },
  })

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const er: S = {}
    if (!cur) er.cur = 'Enter your current password'
    if (pwd.length < 10 || !/[A-Za-z]/.test(pwd) || !/\d/.test(pwd)) er.pwd = 'At least 10 characters, with letters and numbers'
    else if (pwd === cur) er.pwd = 'Choose a different password'
    if (confirm !== pwd) er.confirm = 'Passwords do not match'
    setErrors(er)
    if (Object.keys(er).length === 0) save.mutate()
  }

  const type = show ? 'text' : 'password'
  return (
    <form id="password" onSubmit={submit} className="mt-6 scroll-mt-24">
      <Panel
        title="Your account · change password"
        action={
          <button type="button" className="btn-ghost btn-sm" onClick={() => setShow((v) => !v)}>
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />} {show ? 'Hide' : 'Show'}
          </button>
        }
      >
        <div className="grid gap-5 p-5 sm:grid-cols-3">
          <Field label="Current password" error={errors.cur}>
            <input className="input" type={type} autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} />
          </Field>
          <Field label="New password" error={errors.pwd} hint="10+ characters, letters and numbers">
            <input className="input" type={type} autoComplete="new-password" value={pwd} onChange={(e) => setPwd(e.target.value)} />
          </Field>
          <Field label="Confirm new password" error={errors.confirm}>
            <input className="input" type={type} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </Field>
        </div>
        <div className="flex justify-end border-t border-line px-5 py-4">
          <button className="btn-primary" disabled={save.isPending}>
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Change password
          </button>
        </div>
      </Panel>
    </form>
  )
}

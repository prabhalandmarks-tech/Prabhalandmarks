/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BadgeCheck, Eye, EyeOff, Loader2, Pencil, UserPlus, UsersRound } from 'lucide-react'
import { api, ApiError, errorMessage } from '../lib/api'
import type { Staff } from '../lib/types'
import { cn, formatDate, timeAgo } from '../lib/format'
import { ConfirmDialog, EmptyState, ErrorState, Field, Modal, Spinner } from '../components/ui'
import { useToast } from '../lib/toast'
import { PageHeader } from './shared'

type Form = Record<'fullName' | 'email' | 'mobile' | 'designation' | 'employeeCode' | 'panNumber' | 'aadhaarNumber' | 'address' | 'joinedOn' | 'password', string>

const EMPTY: Form = {
  fullName: '', email: '', mobile: '', designation: '', employeeCode: '', panNumber: '', aadhaarNumber: '', address: '', joinedOn: '', password: '',
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export default function StaffPage() {
  const qc = useQueryClient()
  const toast = useToast()
  const [editing, setEditing] = useState<Staff | 'new' | null>(null)
  const [confirm, setConfirm] = useState<Staff | null>(null)

  const query = useQuery({ queryKey: ['admin', 'staff'], queryFn: () => api<Staff[]>('/api/admin/staff') })

  const toggle = useMutation({
    mutationFn: (s: Staff) => api<Staff>(`/api/admin/staff/${s.id}/active`, { method: 'PATCH', body: { active: !s.active } }),
    onSuccess: (s) => {
      qc.invalidateQueries({ queryKey: ['admin', 'staff'] })
      toast.success(s.active ? 'Staff re-activated' : 'Staff deactivated', s.fullName)
      setConfirm(null)
    },
    onError: (e) => toast.error('Could not update', errorMessage(e)),
  })

  return (
    <div>
      <PageHeader
        title="Staff"
        sub="Employees who add and update listings. Everything they submit waits for your approval before it goes on the website."
        actions={
          <button className="btn-primary" onClick={() => setEditing('new')}>
            <UserPlus className="h-4 w-4" /> Add staff
          </button>
        }
      />

      {query.isLoading ? (
        <div className="grid h-64 place-items-center"><Spinner className="h-7 w-7" /></div>
      ) : query.error ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : !query.data?.length ? (
        <EmptyState
          icon={<UsersRound className="h-7 w-7" />}
          title="No staff yet"
          body="Add an employee with their KYC details. They sign in at /admin with the email and password you set."
          action={<button className="btn-primary" onClick={() => setEditing('new')}><UserPlus className="h-4 w-4" /> Add staff</button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {query.data.map((s) => (
            <div key={s.id} className={cn('min-w-0 rounded-2xl border border-line bg-white p-5 shadow-card', !s.active && 'opacity-60')}>
              <div className="flex items-start gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ink-900 text-lg font-bold text-gold-400">
                  {s.fullName.charAt(0)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold">{s.fullName}</p>
                  <p className="truncate text-sm text-muted">{[s.designation, s.employeeCode].filter(Boolean).join(' · ') || 'Staff'}</p>
                </div>
                <span className={cn('badge', s.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600')}>
                  {s.active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                <Item k="Email" v={s.email} wide />
                <Item k="Mobile" v={s.mobile} />
                <Item k="Joined" v={s.joinedOn ? formatDate(s.joinedOn) : '—'} />
                <Item k="PAN" v={s.panNumber ?? '—'} />
                <Item k="Aadhaar" v={s.aadhaarLast4 ? `XXXX XXXX ${s.aadhaarLast4}` : '—'} />
                <Item k="Listings" v={String(s.listings)} />
                <Item k="Awaiting approval" v={String(s.pending)} />
                <Item k="Last sign-in" v={s.lastLoginAt ? timeAgo(s.lastLoginAt) : 'Never'} wide />
              </dl>
              <div className="mt-4 flex gap-2 border-t border-line pt-4">
                <button className="btn-outline btn-sm flex-1" onClick={() => setEditing(s)}>
                  <Pencil className="h-4 w-4" /> Edit
                </button>
                <button
                  className={cn('btn-sm flex-1', s.active ? 'btn-ghost text-red-600' : 'btn-ghost text-emerald-700')}
                  onClick={() => (s.active ? setConfirm(s) : toggle.mutate(s))}
                >
                  {s.active ? 'Deactivate' : 'Re-activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && <StaffForm staff={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}

      <ConfirmDialog
        open={!!confirm}
        title="Deactivate this staff member?"
        body={<><b>{confirm?.fullName}</b> will be signed out and cannot sign in or submit listings until re-activated. Their listings stay as they are.</>}
        confirmLabel="Deactivate"
        danger
        busy={toggle.isPending}
        onConfirm={() => confirm && toggle.mutate(confirm)}
        onClose={() => setConfirm(null)}
      />
    </div>
  )
}

function Item({ k, v, wide }: { k: string; v: string; wide?: boolean }) {
  return (
    <div className={cn('min-w-0', wide && 'col-span-2')}>
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">{k}</dt>
      <dd className="truncate font-medium">{v}</dd>
    </div>
  )
}

function StaffForm({ staff, onClose }: { staff: Staff | null; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [f, setF] = useState<Form>(() =>
    staff
      ? {
          ...EMPTY,
          fullName: staff.fullName, email: staff.email, mobile: staff.mobile, designation: staff.designation ?? '',
          employeeCode: staff.employeeCode ?? '', panNumber: staff.panNumber ?? '', address: staff.address ?? '', joinedOn: staff.joinedOn ?? '',
        }
      : EMPTY,
  )
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({})
  const [show, setShow] = useState(false)
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    let v = e.target.value
    if (k === 'panNumber') v = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)
    if (k === 'aadhaarNumber') v = v.replace(/\D/g, '').slice(0, 12)
    if (k === 'mobile') v = v.replace(/\D/g, '').slice(0, 10)
    setF((o) => ({ ...o, [k]: v }))
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }))
  }

  const save = useMutation({
    mutationFn: () => {
      const body = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() === '' ? null : v.trim()]))
      return staff
        ? api<Staff>(`/api/admin/staff/${staff.id}`, { method: 'PUT', body })
        : api<Staff>('/api/admin/staff', { method: 'POST', body })
    },
    onSuccess: (s) => {
      qc.invalidateQueries({ queryKey: ['admin', 'staff'] })
      toast.success(staff ? 'Staff updated' : 'Staff added', staff ? s.fullName : `${s.fullName} can now sign in at /admin with ${s.email}`)
      onClose()
    },
    onError: (e) => {
      if (e instanceof ApiError && e.fields) setErrors(e.fields as typeof errors)
      toast.error('Could not save', errorMessage(e))
    },
  })

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const er: typeof errors = {}
    if (f.fullName.trim().length < 2) er.fullName = 'Enter the full name'
    if (!EMAIL_RE.test(f.email.trim())) er.email = 'Enter a valid email'
    if (!/^[6-9]\d{9}$/.test(f.mobile)) er.mobile = '10-digit mobile number'
    if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(f.panNumber)) er.panNumber = 'PAN looks like ABCDE1234F'
    if (!staff || f.aadhaarNumber) {
      if (!/^[2-9]\d{11}$/.test(f.aadhaarNumber)) er.aadhaarNumber = '12-digit Aadhaar number'
    }
    if (!staff || f.password) {
      if (f.password.length < 10 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) er.password = '10+ characters with letters and numbers'
    }
    setErrors(er)
    if (Object.keys(er).length === 0) save.mutate()
  }

  return (
    <Modal open onClose={onClose} size="lg" title={staff ? `Edit ${staff.fullName}` : 'Add staff member'}>
      <form onSubmit={submit} className="grid gap-4 px-5 pt-5 sm:grid-cols-2 sm:px-6 sm:pt-6">
        <p className="sm:col-span-2 -mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-gold-700">Profile</p>
        <Field label="Full name" required error={errors.fullName}><input className="input" value={f.fullName} onChange={set('fullName')} /></Field>
        <Field label="Designation" error={errors.designation}><input className="input" value={f.designation} onChange={set('designation')} placeholder="Sales executive" /></Field>
        <Field label="Email (sign-in ID)" required error={errors.email}><input className="input" type="email" value={f.email} onChange={set('email')} /></Field>
        <Field label="Mobile" required error={errors.mobile}><input className="input" inputMode="numeric" value={f.mobile} onChange={set('mobile')} placeholder="9876543210" /></Field>
        <Field label="Employee ID" error={errors.employeeCode}><input className="input" value={f.employeeCode} onChange={set('employeeCode')} placeholder="PL-014" /></Field>
        <Field label="Joining date" error={errors.joinedOn}><input className="input" type="date" value={f.joinedOn} onChange={set('joinedOn')} /></Field>

        <p className="sm:col-span-2 mt-2 -mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-gold-700">
          <BadgeCheck className="h-3.5 w-3.5" /> KYC
        </p>
        <Field label="PAN" required error={errors.panNumber}><input className="input uppercase tracking-wider" value={f.panNumber} onChange={set('panNumber')} placeholder="ABCDE1234F" /></Field>
        <Field
          label="Aadhaar number"
          required={!staff}
          error={errors.aadhaarNumber}
          hint={staff ? (staff.aadhaarLast4 ? `On file: XXXX XXXX ${staff.aadhaarLast4}. Leave blank to keep.` : 'Leave blank to keep') : 'Only the last 4 digits are shown after saving'}
        >
          <input className="input tracking-wider" inputMode="numeric" value={f.aadhaarNumber} onChange={set('aadhaarNumber')} placeholder="12 digits" />
        </Field>
        <Field label="Address" className="sm:col-span-2" error={errors.address}>
          <textarea className="input" rows={2} value={f.address} onChange={set('address')} />
        </Field>

        <p className="sm:col-span-2 mt-2 -mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-gold-700">Sign-in</p>
        <Field
          label={staff ? 'New password' : 'Password'}
          required={!staff}
          className="sm:col-span-2"
          error={errors.password}
          hint={staff ? 'Leave blank to keep the current password' : 'Share it with the employee privately. 10+ characters, letters and numbers.'}
        >
          <div className="relative">
            <input className="input pr-10" type={show ? 'text' : 'password'} autoComplete="new-password" value={f.password} onChange={set('password')} />
            <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" aria-label="Toggle password visibility">
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <div className="sticky bottom-0 -mx-5 mt-2 flex justify-end gap-2 border-t border-line bg-white px-5 py-3.5 pb-[max(14px,env(safe-area-inset-bottom))] sm:col-span-2 sm:-mx-6 sm:px-6">
          <button type="button" className="btn-ghost flex-1 sm:flex-none" onClick={onClose}>Cancel</button>
          <button className="btn-primary flex-[2] sm:flex-none" disabled={save.isPending}>
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {staff ? 'Save changes' : 'Add staff'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

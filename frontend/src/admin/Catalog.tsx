/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, ListPlus, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { api, ApiError, errorMessage } from '../lib/api'
import type { Category, CustomField, CustomFieldKind, Division, PropertyType } from '../lib/types'
import { cn } from '../lib/format'
import { ErrorState, Field, Modal, Spinner } from '../components/ui'
import { useToast } from '../lib/toast'
import { PageHeader, Panel } from './shared'

type Draft = Omit<PropertyType, 'id'> & { id?: number }

const blank = (division: Division, category: Category): Draft => ({
  division, category, code: '', label: '', description: '', hasRooms: category === 'RESIDENTIAL', isLand: false, isOffice: false, active: true, sortOrder: 100, fields: [],
})

export default function Catalog() {
  const qc = useQueryClient()
  const toast = useToast()
  const [edit, setEdit] = useState<Draft | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const query = useQuery({ queryKey: ['admin', 'types'], queryFn: () => api<PropertyType[]>('/api/admin/property-types') })

  const save = useMutation({
    mutationFn: (d: Draft) =>
      d.id ? api<PropertyType>(`/api/admin/property-types/${d.id}`, { method: 'PUT', body: d }) : api<PropertyType>('/api/admin/property-types', { method: 'POST', body: d }),
    onSuccess: (t) => {
      qc.invalidateQueries({ queryKey: ['admin', 'types'] })
      qc.invalidateQueries({ queryKey: ['meta'] })
      toast.success(edit?.id ? 'Property type updated' : 'Property type added', t.label)
      setEdit(null)
    },
    onError: (e) => {
      if (e instanceof ApiError && e.fields) setErrors(e.fields)
      toast.error('Could not save', errorMessage(e))
    },
  })

  const open = (d: Draft) => {
    setErrors({})
    setEdit(d)
  }

  return (
    <div>
      <PageHeader title="Categories & property types" sub="Control which property types appear in each division. Inactive types are hidden from the website and the listing wizard." />
      {query.isLoading ? (
        <div className="grid h-64 place-items-center"><Spinner className="h-7 w-7" /></div>
      ) : query.error ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : (
        <div className="grid gap-6 xl:grid-cols-2">
          {(['SALES', 'RENTALS'] as Division[]).flatMap((div) =>
            (['RESIDENTIAL', 'COMMERCIAL'] as Category[]).map((cat) => {
              const rows = (query.data ?? []).filter((t) => t.division === div && t.category === cat).sort((a, b) => a.sortOrder - b.sortOrder)
              return (
                <Panel
                  key={div + cat}
                  title={`${div === 'SALES' ? 'Prabha Sales' : 'Prabha Rentals'} · ${cat === 'RESIDENTIAL' ? 'Residential' : 'Commercial'}`}
                  action={
                    <button className="btn-ghost btn-sm" onClick={() => open(blank(div, cat))}>
                      <Plus className="h-4 w-4" /> Add type
                    </button>
                  }
                >
                  <ul className="divide-y divide-line">
                    {rows.map((t) => (
                      <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                        <div className="min-w-0 flex-1">
                          <p className={cn('font-semibold', !t.active && 'text-muted line-through')}>{t.label}</p>
                          <p className="truncate text-xs text-muted">
                            {t.code}
                            {t.hasRooms && ' · rooms'}
                            {t.isLand && ' · land'}
                            {t.isOffice && ' · office'}
                            {t.fields.length > 0 && ` · ${t.fields.length} extra field${t.fields.length === 1 ? '' : 's'}`}
                          </p>
                        </div>
                        {!t.active && <span className="badge bg-slate-100 text-slate-600">inactive</span>}
                        <button className="rounded-lg p-2 text-muted hover:bg-sand hover:text-ink-900" onClick={() => open({ ...t, description: t.description ?? '' })} aria-label={`Edit ${t.label}`}>
                          <Pencil className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                    {rows.length === 0 && <li className="px-5 py-6 text-sm text-muted">No types yet.</li>}
                  </ul>
                </Panel>
              )
            }),
          )}
        </div>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? `Edit ${edit.label}` : 'Add property type'} size="lg">
        {edit && (
          <form
            className="grid gap-4 p-6"
            onSubmit={(e) => {
              e.preventDefault()
              save.mutate(edit)
            }}
          >
            <p className="text-sm text-muted">
              {edit.division === 'SALES' ? 'Prabha Sales' : 'Prabha Rentals'} › {edit.category === 'RESIDENTIAL' ? 'Residential' : 'Commercial'}
            </p>
            <Field label="Display name" required error={errors.label}>
              <input className="input" value={edit.label} maxLength={80} onChange={(e) => setEdit({ ...edit, label: e.target.value, code: edit.id ? edit.code : e.target.value.toUpperCase().trim().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') })} />
            </Field>
            <Field label="Code" required error={errors.code} hint={edit.id ? 'Codes cannot change once properties use them' : 'UPPER_SNAKE_CASE, used in URLs and filters'}>
              <input className="input font-mono" value={edit.code} disabled={!!edit.id} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })} />
            </Field>
            <Field label="Short description" error={errors.description}>
              <input className="input" value={edit.description ?? ''} maxLength={200} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Check label="Has bedrooms" on={edit.hasRooms} set={(v) => setEdit({ ...edit, hasRooms: v })} />
              <Check label="Land / plot" on={edit.isLand} set={(v) => setEdit({ ...edit, isLand: v })} />
              <Check label="Office fields" on={edit.isOffice} set={(v) => setEdit({ ...edit, isOffice: v })} />
              <Check label="Active" on={edit.active} set={(v) => setEdit({ ...edit, active: v })} />
            </div>
            <Field label="Sort order" hint="Lower numbers appear first">
              <input className="input" type="number" value={edit.sortOrder} onChange={(e) => setEdit({ ...edit, sortOrder: Number(e.target.value) || 0 })} />
            </Field>
            <FieldsEditor
              fields={edit.fields}
              onChange={(fields) => setEdit({ ...edit, fields })}
              others={(query.data ?? []).filter((t) => t.id !== edit.id && t.fields.length > 0)}
            />
            <div className="mt-2 flex justify-end gap-3">
              <button type="button" className="btn-outline" onClick={() => setEdit(null)}>Cancel</button>
              <button className="btn-primary" disabled={save.isPending || !edit.label.trim() || !edit.code || !fieldsValid(edit.fields)}>
                {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}

function Check({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <label className={cn('flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm font-semibold transition', on ? 'border-ink-900 bg-ink-50' : 'border-line')}>
      <input type="checkbox" className="h-4 w-4 accent-[#0e1c3f]" checked={on} onChange={(e) => set(e.target.checked)} />
      {label}
    </label>
  )
}

const KINDS: { value: CustomFieldKind; label: string; hint: string }[] = [
  { value: 'YES_NO', label: 'Yes / No', hint: 'e.g. Pets allowed' },
  { value: 'SELECT', label: 'Choose from list', hint: 'e.g. Water supply' },
  { value: 'NUMBER', label: 'Number', hint: 'e.g. Notice period (months)' },
  { value: 'TEXT', label: 'Short text', hint: 'e.g. Nearest school' },
]

function fieldsValid(fields: CustomField[]) {
  const names = fields.map((f) => f.label.trim().toLowerCase())
  return fields.every((f) => f.label.trim() && (f.type !== 'SELECT' || f.options.filter((o) => o.trim()).length >= 2)) && new Set(names).size === names.length
}

/** Lets the admin add, reorder and remove the extra fields the listing form asks for this type. */
function FieldsEditor({ fields, onChange, others }: { fields: CustomField[]; onChange: (f: CustomField[]) => void; others: PropertyType[] }) {
  const set = (i: number, patch: Partial<CustomField>) => onChange(fields.map((f, j) => (j === i ? { ...f, ...patch } : f)))
  const move = (i: number, d: number) => {
    const next = [...fields]
    const [f] = next.splice(i, 1)
    next.splice(i + d, 0, f)
    onChange(next)
  }
  const add = () => onChange([...fields, { key: '', label: '', type: 'YES_NO', options: [], unit: null, required: false, filterable: false }])
  const copyFrom = (id: string) => {
    const src = others.find((t) => String(t.id) === id)
    if (!src) return
    const have = new Set(fields.map((f) => f.label.trim().toLowerCase()))
    onChange([...fields, ...src.fields.filter((f) => !have.has(f.label.toLowerCase())).map((f) => ({ ...f, key: '' }))])
  }
  const names = fields.map((f) => f.label.trim().toLowerCase())

  return (
    <div className="rounded-xl border border-line">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-sand/50 px-4 py-3">
        <div>
          <p className="text-sm font-semibold">Extra fields</p>
          <p className="text-xs text-muted">Asked in the listing form and shown on the property page, e.g. Pets allowed, Gated community.</p>
        </div>
        {others.length > 0 && (
          <select className="input h-9 w-auto py-1 text-sm" value="" onChange={(e) => copyFrom(e.target.value)} aria-label="Copy fields from another type">
            <option value="">Copy fields from…</option>
            {others.map((t) => (
              <option key={t.id} value={t.id}>
                {t.division === 'SALES' ? 'Sales' : 'Rentals'} · {t.label} ({t.fields.length})
              </option>
            ))}
          </select>
        )}
      </div>
      <ul className="divide-y divide-line">
        {fields.map((f, i) => {
          const dup = f.label.trim() !== '' && names.indexOf(f.label.trim().toLowerCase()) !== i
          const fewOptions = f.type === 'SELECT' && f.options.filter((o) => o.trim()).length < 2
          return (
            <li key={f.key || `new-${i}`} className="grid gap-3 px-4 py-3">
              <div className="flex flex-wrap items-start gap-2">
                <input
                  className={cn('input min-w-[10rem] flex-1', dup && 'border-red-400')}
                  placeholder="Field name, e.g. Pets allowed"
                  maxLength={80}
                  value={f.label}
                  onChange={(e) => set(i, { label: e.target.value })}
                  aria-label="Field name"
                />
                <select
                  className="input w-auto"
                  value={f.type}
                  disabled={!!f.key}
                  title={f.key ? 'The kind of a saved field cannot change' : undefined}
                  onChange={(e) => {
                    const type = e.target.value as CustomFieldKind
                    set(i, { type, options: [], unit: null, filterable: f.filterable && (type === 'YES_NO' || type === 'SELECT') })
                  }}
                  aria-label="Kind of field"
                >
                  {KINDS.map((k) => (
                    <option key={k.value} value={k.value}>{k.label}</option>
                  ))}
                </select>
                <div className="flex items-center">
                  <button type="button" className="rounded-lg p-2 text-muted hover:bg-sand disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" className="rounded-lg p-2 text-muted hover:bg-sand disabled:opacity-30" disabled={i === fields.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown className="h-4 w-4" /></button>
                  <button type="button" className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-red-600" onClick={() => onChange(fields.filter((_, j) => j !== i))} aria-label={`Remove ${f.label || 'field'}`}><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              {dup && <p className="field-error -mt-1">Another field already has this name</p>}
              {f.type === 'SELECT' && (
                <div>
                  <input
                    className={cn('input', fewOptions && 'border-amber-400')}
                    placeholder="Choices, separated by commas: 24 hours, Municipal, Borewell"
                    value={f.options.join(', ')}
                    onChange={(e) => set(i, { options: e.target.value.split(',').map((o) => o.replace(/^\s+/, '')) })}
                    aria-label="Choices"
                  />
                  {fewOptions && <p className="mt-1 text-xs text-amber-700">Add at least 2 choices</p>}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-4 text-sm">
                {f.type === 'NUMBER' && (
                  <input className="input h-9 w-36 py-1" placeholder="Unit, e.g. months" maxLength={20} value={f.unit ?? ''} onChange={(e) => set(i, { unit: e.target.value || null })} aria-label="Unit" />
                )}
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input type="checkbox" className="h-4 w-4 accent-[#0e1c3f]" checked={f.required} onChange={(e) => set(i, { required: e.target.checked })} />
                  Required to publish
                </label>
                {(f.type === 'YES_NO' || f.type === 'SELECT') && (
                  <label className="inline-flex cursor-pointer items-center gap-2" title="Visitors can filter Explore Sales / Rentals by this field">
                    <input type="checkbox" className="h-4 w-4 accent-[#0e1c3f]" checked={f.filterable} onChange={(e) => set(i, { filterable: e.target.checked })} />
                    Show as search filter
                  </label>
                )}
                {!f.label.trim() && <span className="text-xs text-muted">{KINDS.find((k) => k.value === f.type)?.hint}</span>}
              </div>
            </li>
          )
        })}
        {fields.length === 0 && <li className="px-4 py-5 text-sm text-muted">No extra fields yet.</li>}
      </ul>
      <div className="border-t border-line px-4 py-3">
        <button type="button" className="btn-ghost btn-sm" onClick={add}>
          <ListPlus className="h-4 w-4" /> Add field
        </button>
      </div>
    </div>
  )
}

/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useEffect, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Search, Trash2, Users as UsersIcon } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { api, errorMessage } from '../lib/api'
import type { Page, User } from '../lib/types'
import { cn, formatDate, timeAgo } from '../lib/format'
import { ConfirmDialog, EmptyState, ErrorState, Pagination, Spinner } from '../components/ui'
import { useToast } from '../lib/toast'
import { PageHeader } from './shared'

interface Row {
  user: User
  enquiries: number
}

export default function Users() {
  const qc = useQueryClient()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  const [page, setPage] = useState(0)
  const [confirm, setConfirm] = useState<User | null>(null)
  const [remove, setRemove] = useState<User | null>(null)
  const isSuper = useAuth().admin?.role === 'SUPER_ADMIN'

  useEffect(() => {
    const t = setTimeout(() => {
      setTerm(q.trim())
      setPage(0)
    }, 350)
    return () => clearTimeout(t)
  }, [q])

  const query = useQuery({
    queryKey: ['admin', 'users', term, page],
    queryFn: () => api<Page<Row>>('/api/admin/users', { query: { q: term, page, size: 20 } }),
    placeholderData: keepPreviousData,
  })

  const toggle = useMutation({
    mutationFn: (u: User) => api<User>(`/api/admin/users/${u.id}/active`, { method: 'PATCH', body: { active: !u.active } }),
    onSuccess: (u) => {
      qc.invalidateQueries({ queryKey: ['admin', 'users'] })
      toast.success(u.active ? 'Account re-activated' : 'Account blocked', u.fullName)
      setConfirm(null)
    },
    onError: (e) => toast.error('Could not update', errorMessage(e)),
  })

  const del = useMutation({
    mutationFn: (u: User) => api(`/api/admin/users/${u.id}`, { method: 'DELETE' }),
    onSuccess: (_, u) => {
      qc.invalidateQueries({ queryKey: ['admin', 'users'] })
      toast.success('Customer deleted', `${u.fullName} and their enquiries were removed permanently.`)
      setRemove(null)
    },
    onError: (e) => toast.error('Could not delete', errorMessage(e)),
  })

  return (
    <div>
      <PageHeader title="Customers" sub="Registered buyers and tenants. Blocked accounts cannot sign in or send enquiries." />
      <div className="relative mb-4 max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input className="input pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, mobile or email" />
      </div>

      {query.isLoading ? (
        <div className="grid h-64 place-items-center"><Spinner className="h-7 w-7" /></div>
      ) : query.error ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : !query.data?.content.length ? (
        <EmptyState icon={<UsersIcon className="h-6 w-6" />} title="No customers yet" body="Customers appear here once they register with their mobile number." />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="border-b border-line bg-ivory text-left text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Contact</th>
                  <th className="px-5 py-3 font-semibold">Enquiries</th>
                  <th className="px-5 py-3 font-semibold">Joined</th>
                  <th className="px-5 py-3 font-semibold">Last login</th>
                  <th className="px-5 py-3 text-right font-semibold">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {query.data.content.map(({ user: u, enquiries }) => (
                  <tr key={u.id} className={cn(!u.active && 'bg-slate-50 text-muted')}>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink-900 text-xs font-bold text-gold-400">
                          {u.fullName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
                        </span>
                        <span>
                          <span className="block font-semibold">{u.fullName}</span>
                          {u.interest && (
                            <span className="badge mt-0.5 bg-gold-100 text-gold-700">
                              Wants to {({ BUY: 'buy', RENT: 'rent', SELL: 'sell', LET_OUT: 'rent out' } as const)[u.interest].toString()}
                            </span>
                          )}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <p>+91 {u.mobile}</p>
                      <p className="text-xs text-muted">{u.email}</p>
                      {u.whatsappOptIn && <p className="text-[11px] font-semibold text-emerald-700">WhatsApp updates: yes</p>}
                    </td>
                    <td className="px-5 py-3.5 font-semibold">{enquiries}</td>
                    <td className="px-5 py-3.5">{formatDate(u.createdAt)}</td>
                    <td className="px-5 py-3.5">{u.lastLoginAt ? timeAgo(u.lastLoginAt) : '—'}</td>
                    <td className="px-5 py-3.5 text-right">
                      {u.active ? (
                        <button className="btn-ghost btn-sm text-red-600 hover:bg-red-50" onClick={() => setConfirm(u)}>Block</button>
                      ) : (
                        <button className="btn-outline btn-sm" onClick={() => toggle.mutate(u)} disabled={toggle.isPending}>Unblock</button>
                      )}
                      {isSuper && (
                        <button className="btn-ghost btn-sm ml-1 text-red-700 hover:bg-red-50" title="Delete permanently" aria-label={`Delete ${u.fullName} permanently`} onClick={() => setRemove(u)}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-6">
            <Pagination page={page} totalPages={query.data.totalPages} onChange={setPage} />
          </div>
        </>
      )}

      <ConfirmDialog
        open={!!confirm}
        title={`Block ${confirm?.fullName ?? ''}?`}
        body="They will be signed out of new sessions and won't be able to sign in or send enquiries until you unblock them."
        confirmLabel="Block account"
        danger
        busy={toggle.isPending}
        onConfirm={() => confirm && toggle.mutate(confirm)}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={!!remove}
        title={`Delete ${remove?.fullName ?? ''} permanently?`}
        body={<>Their account, enquiries and saved properties are erased from the database. <b>This cannot be undone.</b> To only stop them signing in, use Block instead.</>}
        confirmLabel="Delete permanently"
        danger
        busy={del.isPending}
        onConfirm={() => remove && del.mutate(remove)}
        onClose={() => setRemove(null)}
      />
    </div>
  )
}

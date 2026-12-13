/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { History } from 'lucide-react'
import { api, errorMessage } from '../lib/api'
import type { AuditEntry, Page } from '../lib/types'
import { formatDate, titleCase } from '../lib/format'
import { EmptyState, ErrorState, Pagination, Spinner } from '../components/ui'
import { PageHeader } from './shared'

export default function Activity() {
  const [page, setPage] = useState(0)
  const query = useQuery({
    queryKey: ['admin', 'audit', page],
    queryFn: () => api<Page<AuditEntry>>('/api/admin/audit-logs', { query: { page, size: 30 } }),
    placeholderData: keepPreviousData,
  })

  return (
    <div>
      <PageHeader title="Activity log" sub="A record of sign-ins, listing changes, enquiry updates and settings changes." />
      {query.isLoading ? (
        <div className="grid h-64 place-items-center"><Spinner className="h-7 w-7" /></div>
      ) : query.error ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : !query.data?.content.length ? (
        <EmptyState icon={<History className="h-6 w-6" />} title="No activity yet" />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-line bg-ivory text-left text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">When (IST)</th>
                  <th className="px-5 py-3 font-semibold">Who</th>
                  <th className="px-5 py-3 font-semibold">Action</th>
                  <th className="px-5 py-3 font-semibold">Details</th>
                  <th className="px-5 py-3 font-semibold">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {query.data.content.map((a) => (
                  <tr key={a.id}>
                    <td className="whitespace-nowrap px-5 py-3 text-muted">{formatDate(a.createdAt, true)}</td>
                    <td className="px-5 py-3 font-semibold">{a.actorName ?? 'System'}</td>
                    <td className="px-5 py-3">
                      <span className="badge bg-sand text-ink-800">{titleCase(a.action)}</span>
                    </td>
                    <td className="max-w-[340px] px-5 py-3">
                      <span className="line-clamp-2">
                        {a.entityType && <span className="text-muted">{titleCase(a.entityType)} {a.entityId ? `#${a.entityId}` : ''} · </span>}
                        {a.details}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-muted">{a.ip ?? '—'}</td>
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
    </div>
  )
}

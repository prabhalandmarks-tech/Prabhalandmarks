/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { CheckCircle2, Loader2, MailX } from 'lucide-react'
import { api, errorMessage } from '../lib/api'
import { usePageMeta } from '../lib/seo'

/** Landing page of the unsubscribe link in marketing emails. Asks once, so mail scanners can't unsubscribe people. */
export default function Unsubscribe() {
  usePageMeta('Unsubscribe')
  const [sp] = useSearchParams()
  const u = sp.get('u') ?? ''
  const t = sp.get('t') ?? ''
  const [done, setDone] = useState(false)
  const go = useMutation({ mutationFn: () => api('/api/public/unsubscribe', { method: 'POST', body: { u, t } }), onSuccess: () => setDone(true) })

  return (
    <section className="container-x grid min-h-[60vh] place-items-center py-16">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-8 text-center shadow-card">
        {done ? (
          <>
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h1 className="mt-4 text-2xl font-medium">You're unsubscribed</h1>
            <p className="mt-2 text-sm text-muted">You won't get offers and updates by email any more. Replies to your own enquiries still reach you.</p>
          </>
        ) : (
          <>
            <MailX className="mx-auto h-12 w-12 text-gold-600" />
            <h1 className="mt-4 text-2xl font-medium">Stop offers and updates?</h1>
            <p className="mt-2 text-sm text-muted">We'll stop sending you marketing emails from Prabha Landmarks.</p>
            {!u || !t ? (
              <p className="mt-6 text-sm font-semibold text-red-700">This link is incomplete. Please use the link from the email.</p>
            ) : (
              <button className="btn-primary mt-6 w-full justify-center" disabled={go.isPending} onClick={() => go.mutate()}>
                {go.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Unsubscribe
              </button>
            )}
            {go.error && <p className="mt-3 text-sm text-red-700">{errorMessage(go.error)}</p>}
          </>
        )}
        <Link to="/" className="mt-6 inline-block text-sm font-semibold text-ink-900 underline">Back to the website</Link>
      </div>
    </section>
  )
}

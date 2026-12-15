/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, errorMessage } from './api'
import { useAuth } from './auth'
import { useToast } from './toast'
import { loadRazorpay } from './plans'
import type { Checkout, Plan, Subscription } from './types'

type RazorpayResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }
type RazorpayInstance = { open: () => void; on: (ev: string, fn: (r: { error?: { description?: string } }) => void) => void }
declare global {
  interface Window { Razorpay?: new (opts: Record<string, unknown>) => RazorpayInstance }
}

/** Buys a plan: sign in if needed, open Razorpay Checkout, then confirm the payment with our server. */
export function useCheckout(onPaid?: (s: Subscription) => void) {
  const { user, requireAuth } = useAuth()
  const toast = useToast()
  const qc = useQueryClient()
  const [busy, setBusy] = useState<number | null>(null)
  const [paid, setPaid] = useState<Subscription | null>(null)

  const buy = async (plan: Plan) => {
    if (!user && !(await requireAuth(`Sign in to choose the ${plan.name} plan`))) return
    setBusy(plan.id)
    try {
      const co = await api<Checkout>('/api/me/subscription/checkout', { method: 'POST', body: { planId: plan.id } })
      await loadRazorpay()
      if (!window.Razorpay) throw new Error('The payment window could not open. Please try again.')
      const rzp = new window.Razorpay({
        key: co.keyId,
        amount: co.amountPaise,
        currency: co.currency,
        order_id: co.orderId,
        name: 'Prabha Landmarks',
        description: `${co.planName} plan`,
        image: location.origin + '/icon-192.png',
        prefill: { name: co.name, email: co.email ?? '', contact: co.mobile ? '+91' + co.mobile : '' },
        notes: { plan: co.planName },
        theme: { color: '#0E1C3F' },
        modal: { ondismiss: () => setBusy(null), confirm_close: true },
        handler: async (r: RazorpayResponse) => {
          try {
            const sub = await api<Subscription>('/api/me/subscription/verify', {
              method: 'POST',
              body: { orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature },
            })
            await qc.invalidateQueries({ queryKey: ['me', 'subscription'] })
            if (onPaid) onPaid(sub)
            else setPaid(sub)
          } catch (e) {
            toast.error('Payment received, confirmation pending', errorMessage(e))
          } finally {
            setBusy(null)
          }
        },
      })
      rzp.on('payment.failed', (r) => toast.error('Payment failed', r.error?.description || 'No money was taken. Please try again.'))
      rzp.open()
    } catch (e) {
      setBusy(null)
      toast.error('Could not start the payment', errorMessage(e))
    }
  }

  return { buy, busy, paid, clearPaid: () => setPaid(null) }
}

/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CheckCircle2, Clock, Loader2, Mail, MapPin, Phone } from 'lucide-react'
import { api, errorMessage } from '../lib/api'
import { useMeta } from '../lib/queries'
import { useAuth } from '../lib/auth'
import { Field } from '../components/ui'
import { cn } from '../lib/format'
import { usePageMeta } from '../lib/seo'

const schema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(120),
  mobile: z
    .string()
    .trim()
    .regex(/^(\+?91)?[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  email: z.string().trim().email('Enter a valid email address'),
  message: z.string().trim().min(5, 'Tell us a little more').max(2000),
})
type FormData = z.infer<typeof schema>

export default function Contact() {
  usePageMeta('Contact us', 'Talk to a Prabha Landmarks advisor about buying, renting, site visits, or listing your property in Hyderabad.')
  const { data: meta } = useMeta()
  const { user } = useAuth()
  const [sp] = useSearchParams()
  const [sent, setSent] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const c = meta?.contact ?? {}
  const listing = sp.get('topic') === 'list'

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user?.fullName ?? '',
      mobile: user?.mobile ?? '',
      email: user?.email ?? '',
      message: listing
        ? 'I would like to list my property with Prabha Landmarks.\nProperty type:\nLocation:\nExpected price / rent:'
        : '',
    },
  })

  async function onSubmit(d: FormData) {
    setServerError(null)
    try {
      const r = await api<{ message: string }>('/api/public/contact', {
        body: { ...d, mobile: d.mobile.replace(/\D/g, '').slice(-10) },
      })
      setSent(r.message)
    } catch (e) {
      setServerError(errorMessage(e))
    }
  }

  return (
    <>
      <section className="bg-ink-950 pb-14 pt-32 text-white sm:pt-40">
        <div className="container-x">
          <p className="eyebrow">Contact us</p>
          <h1 className="mt-4 text-4xl font-medium sm:text-6xl">{listing ? 'List your property' : "Let's find your landmark"}</h1>
          <p className="mt-4 max-w-xl text-white/70">
            {listing
              ? 'Share a few details and our team will verify, photograph and list your property for serious buyers and tenants.'
              : 'Questions about a property, site visits or selling your property? Our advisors are here to help.'}
          </p>
        </div>
      </section>

      <section className="container-x grid gap-10 py-14 lg:grid-cols-[1fr_400px]">
        <div className="card p-6 sm:p-10">
          {sent ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
              <h2 className="mt-4 text-3xl">Message received</h2>
              <p className="mt-2 text-muted">{sent}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5 sm:grid-cols-2">
              <h2 className="text-2xl sm:col-span-2">Send us a message</h2>
              <Field label="Full name" required error={errors.name?.message}>
                <input className={cn('input', errors.name && 'input-error')} autoComplete="name" {...register('name')} />
              </Field>
              <Field label="Mobile number" required error={errors.mobile?.message}>
                <input className={cn('input', errors.mobile && 'input-error')} inputMode="tel" autoComplete="tel" {...register('mobile')} />
              </Field>
              <Field label="Email address" required error={errors.email?.message} className="sm:col-span-2">
                <input className={cn('input', errors.email && 'input-error')} type="email" autoComplete="email" {...register('email')} />
              </Field>
              <Field label="How can we help?" required error={errors.message?.message} className="sm:col-span-2">
                <textarea rows={6} className={cn('input resize-y', errors.message && 'input-error')} {...register('message')} />
              </Field>
              {serverError && <p className="field-error sm:col-span-2">{serverError}</p>}
              <div className="sm:col-span-2">
                <button className="btn-primary px-8 py-3.5" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />} Send message
                </button>
              </div>
            </form>
          )}
        </div>

        <aside className="space-y-4">
          {[
            { icon: Phone, l: 'Call us', v: c.contact_phone, href: c.contact_phone && `tel:${c.contact_phone.replace(/\s/g, '')}` },
            { icon: Mail, l: 'Email', v: c.contact_email, href: c.contact_email && `mailto:${c.contact_email}` },
            { icon: MapPin, l: 'Office', v: c.office_address },
            { icon: Clock, l: 'Working hours', v: c.office_hours },
          ]
            .filter((x) => x.v)
            .map((x) => (
              <div key={x.l} className="flex gap-4 rounded-2xl border border-line bg-white p-5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold-100 text-gold-700">
                  <x.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">{x.l}</p>
                  {x.href ? (
                    <a href={x.href} className="mt-0.5 block font-semibold hover:text-ink-700">
                      {x.v}
                    </a>
                  ) : (
                    <p className="mt-0.5 font-semibold">{x.v}</p>
                  )}
                </div>
              </div>
            ))}
        </aside>
      </section>
    </>
  )
}

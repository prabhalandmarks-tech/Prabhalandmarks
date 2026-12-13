/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check, Home, KeyRound, Loader2, Mail, ShieldCheck, Smartphone, Tag, UserRound } from 'lucide-react'
import { Modal } from './ui'
import { Logo } from './Logo'
import { useAuth } from '../lib/auth'
import { ApiError, api } from '../lib/api'
import { useToast } from '../lib/toast'
import type { User, UserInterest } from '../lib/types'
import { cn } from '../lib/format'
import { useMeta } from '../lib/queries'

interface OtpResponse {
  expiresInSeconds: number
  resendInSeconds: number
  registered: boolean
  devCode: string | null
}

type Step = 'start' | 'otp' | 'details'
type Errors = Partial<Record<'mobile' | 'email' | 'name' | 'terms' | 'code' | 'form', string>>

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/
const NAME_RE = /^[\p{L} .'-]{2,120}$/u

const INTERESTS: { value: UserInterest; label: string; icon: typeof Home }[] = [
  { value: 'BUY', label: 'Buy', icon: Home },
  { value: 'RENT', label: 'Rent', icon: KeyRound },
  { value: 'SELL', label: 'Sell', icon: Tag },
  { value: 'LET_OUT', label: 'Rent out', icon: UserRound },
]

/** "9876543210" → "98765 43210" while typing */
function formatMobile(v: string) {
  const d = v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10})/, '').slice(0, 10)
  return d.length > 5 ? `${d.slice(0, 5)} ${d.slice(5)}` : d
}

export function AuthModal() {
  const { authPrompt, closeAuthPrompt } = useAuth()
  return (
    <Modal open={authPrompt.open} onClose={() => closeAuthPrompt(false)} size="sm" labelledBy="auth-title">
      {/* mounted only while open, so every opening starts fresh */}
      {authPrompt.open && <AuthBody />}
    </Modal>
  )
}

function AuthBody() {
  const { authPrompt, closeAuthPrompt, signIn } = useAuth()
  const toast = useToast()
  const { data: meta } = useMeta()
  // Admin → Settings decides whether customers confirm their number with an SMS OTP.
  const otpOn = meta?.contact?.otp_required === 'true'

  const [step, setStep] = useState<Step>('start')
  const [mobile, setMobile] = useState('')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [interest, setInterest] = useState<UserInterest | ''>('')
  const [terms, setTerms] = useState(false)
  const [whatsapp, setWhatsapp] = useState(false) // consent must be an active choice (DPDP Act)
  const [devCode, setDevCode] = useState<string | null>(null)
  const [resendIn, setResendIn] = useState(0)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const otpRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (resendIn <= 0) return
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [resendIn])

  const digits = mobile.replace(/\D/g, '')

  function checkStart(): boolean {
    const e: Errors = {}
    if (!digits) e.mobile = 'Mobile number is required'
    else if (!/^[6-9]\d{9}$/.test(digits)) e.mobile = 'Enter a valid 10-digit Indian mobile number'
    if (!otpOn) {
      if (!email.trim()) e.email = 'Email is required'
      else if (!EMAIL_RE.test(email.trim())) e.email = 'Enter a valid email address'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function checkDetails(): boolean {
    const e: Errors = {}
    if (name.trim().length < 2) e.name = 'Please enter your full name'
    else if (!NAME_RE.test(name.trim())) e.name = 'Use letters only'
    if (otpOn) {
      if (!email.trim()) e.email = 'Email is required'
      else if (!EMAIL_RE.test(email.trim())) e.email = 'Enter a valid email address'
    }
    if (!terms) e.terms = 'Please accept to continue'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function registration() {
    return step === 'details'
      ? { fullName: name.trim(), email: email.trim(), interest: interest || undefined, acceptTerms: terms, whatsappUpdates: whatsapp }
      : { email: email.trim() || undefined }
  }

  function done(r: { token: string; user: User }, isNew: boolean) {
    signIn(r.token, r.user)
    toast.success(isNew ? 'Your account is ready' : `Welcome back, ${r.user.fullName.split(' ')[0]}`, 'You are now signed in.')
    closeAuthPrompt(true)
  }

  function handleError(e: unknown) {
    if (e instanceof ApiError) {
      const map: Record<string, keyof Errors> = {
        INVALID_MOBILE: 'mobile', INVALID_EMAIL: 'email', EMAIL_MISMATCH: 'email', EMAIL_IN_USE: 'email',
        INVALID_NAME: 'name', TERMS_REQUIRED: 'terms', OTP_INVALID: 'code', OTP_EXPIRED: 'code', OTP_LOCKED: 'code',
      }
      if (e.code === 'REGISTRATION_REQUIRED') {
        setErrors({})
        setStep('details')
        return
      }
      setErrors({ [map[e.code ?? ''] ?? 'form']: e.message })
    } else setErrors({ form: (e as Error).message })
  }

  /* ------------------------------------------------ without SMS (default) */
  async function quickLogin() {
    if (step === 'details' ? !checkDetails() : !checkStart()) return
    setBusy(true)
    try {
      const r = await api<{ token: string; user: User }>('/api/auth/mobile/login', { body: { mobile: digits, ...registration() } })
      done(r, step === 'details')
    } catch (e) {
      handleError(e)
    } finally {
      setBusy(false)
    }
  }

  /* --------------------------------------------------------- with SMS OTP */
  async function sendOtp() {
    if (!checkStart()) return
    setBusy(true)
    try {
      const r = await api<OtpResponse>('/api/auth/otp/request', { body: { mobile: digits } })
      setDevCode(r.devCode)
      setResendIn(r.resendInSeconds)
      setErrors({})
      setStep('otp')
      setTimeout(() => otpRef.current?.focus(), 50)
    } catch (e) {
      handleError(e)
    } finally {
      setBusy(false)
    }
  }

  async function verifyOtp() {
    if (!/^\d{6}$/.test(code)) return setErrors({ code: 'Enter the 6-digit code' })
    if (step === 'details' && !checkDetails()) return
    setBusy(true)
    try {
      const r = await api<{ token: string; user: User }>('/api/auth/otp/verify', { body: { mobile: digits, code, ...registration() } })
      done(r, step === 'details')
    } catch (e) {
      handleError(e)
    } finally {
      setBusy(false)
    }
  }

  const submit = otpOn ? (step === 'start' ? sendOtp : verifyOtp) : quickLogin
  const isNew = step === 'details'

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-gold-100 blur-3xl" />
      <div className="relative px-6 pb-6 pt-6 sm:px-8">
        <div className="flex items-center justify-between">
          <Logo className="h-8" />
          <button onClick={() => closeAuthPrompt(false)} className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-sand" aria-label="Close">
            ✕
          </button>
        </div>

        {step !== 'start' && (
          <button
            type="button"
            onClick={() => {
              setErrors({})
              setStep(isNew && otpOn ? 'otp' : 'start')
            }}
            className="mt-5 inline-flex items-center gap-1 text-[13px] font-semibold text-ink-700 hover:text-ink-900"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
        )}

        {/* step header */}
        <div className={step === 'start' ? 'mt-6' : 'mt-3'}>
          {isNew && <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-gold-700">Step 2 of 2 · New account</p>}
          <h2 id="auth-title" className="mt-1 text-[24px] leading-tight">
            {step === 'start' ? 'Sign in or create an account' : step === 'otp' ? 'Verify your number' : 'A few details about you'}
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            {step === 'start'
              ? authPrompt.reason ?? 'Save properties, track your enquiries and get a call back from our advisors.'
              : step === 'otp'
                ? <>Enter the 6-digit code sent to <b className="text-ink-900">+91 {formatMobile(digits)}</b></>
                : <>Creating an account for <b className="text-ink-900">+91 {formatMobile(digits)}</b></>}
          </p>
        </div>

        <form
          className="mt-5 space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          {step === 'start' && (
            <>
              <FieldBox label="Mobile number" required error={errors.mobile}>
                <div className={cn('flex overflow-hidden rounded-lg border bg-white focus-within:ring-4', errors.mobile ? 'border-red-400 focus-within:ring-red-100' : 'border-line focus-within:border-ink-700 focus-within:ring-ink-100')}>
                  <span className="flex items-center gap-1.5 border-r border-line bg-sand px-3 text-sm font-semibold text-ink-800">
                    <Smartphone className="h-4 w-4" /> +91
                  </span>
                  <input
                    autoFocus
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={mobile}
                    onChange={(e) => setMobile(formatMobile(e.target.value))}
                    placeholder="98765 43210"
                    aria-invalid={!!errors.mobile}
                    className="w-full px-3.5 py-3 text-[16px] tracking-wide outline-none"
                  />
                  {/^[6-9]\d{9}$/.test(digits) && <Check className="mr-3 h-5 w-5 self-center text-emerald-600" aria-hidden />}
                </div>
              </FieldBox>
              {!otpOn && <EmailField value={email} onChange={setEmail} error={errors.email} hint="We send enquiry updates here. Returning? Use the email you signed up with." />}
            </>
          )}

          {(step === 'otp' || (isNew && otpOn)) && (
            <FieldBox label="One-time code" required error={errors.code}>
              {devCode && (
                <p className="mb-2 rounded-lg border border-dashed border-gold-400 bg-gold-100/60 px-3 py-1.5 text-xs text-gold-700">
                  Development mode: your code is <b className="tracking-widest">{devCode}</b>
                </p>
              )}
              <input
                ref={otpRef}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                className={cn('input text-center font-mono text-2xl tracking-[0.6em]', errors.code && 'border-red-400')}
                placeholder="••••••"
              />
              <p className="mt-2 text-xs text-muted">
                Didn't get it?{' '}
                <button type="button" onClick={sendOtp} disabled={resendIn > 0 || busy} className={cn('font-semibold', resendIn > 0 ? 'text-muted' : 'text-ink-800 hover:underline')}>
                  {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
                </button>
              </p>
            </FieldBox>
          )}

          {isNew && (
            <>
              <FieldBox label="Full name" required error={errors.name}>
                <div className="relative">
                  <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    autoFocus
                    className={cn('input pl-10', errors.name && 'border-red-400')}
                    autoComplete="name"
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="As you'd like our advisor to call you"
                  />
                </div>
              </FieldBox>
              {otpOn && <EmailField value={email} onChange={setEmail} error={errors.email} hint="We send enquiry updates here." />}
              <div>
                <span className="field-label">
                  I'm looking to <span className="font-normal text-muted">(optional)</span>
                </span>
                <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="I'm looking to">
                  {INTERESTS.map((o) => (
                    <button
                      key={o.value}
                      type="button"
                      role="radio"
                      aria-checked={interest === o.value}
                      onClick={() => setInterest(interest === o.value ? '' : o.value)}
                      className={cn(
                        'flex flex-col items-center gap-1 rounded-lg border px-1 py-2.5 text-xs font-semibold transition',
                        interest === o.value ? 'border-ink-900 bg-ink-900 text-white' : 'border-line text-ink-800 hover:border-ink-300',
                      )}
                    >
                      <o.icon className="h-4 w-4" />
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2.5 rounded-xl bg-sand/60 p-3.5">
                <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-snug text-ink-800">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[#0e1c3f]" checked={terms} onChange={(e) => setTerms(e.target.checked)} aria-invalid={!!errors.terms} />
                  <span>
                    I agree to the{' '}
                    <Link to="/terms" target="_blank" className="font-semibold underline">Terms</Link> and{' '}
                    <Link to="/privacy" target="_blank" className="font-semibold underline">Privacy Policy</Link>, and to be contacted by Prabha Landmarks about my enquiries.
                    <span className="text-gold-600">*</span>
                  </span>
                </label>
                {errors.terms && <p className="field-error ml-6">{errors.terms}</p>}
                <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-snug text-ink-800">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[#0e1c3f]" checked={whatsapp} onChange={(e) => setWhatsapp(e.target.checked)} />
                  <span>Send me new matching properties on WhatsApp</span>
                </label>
              </div>
            </>
          )}

          {errors.form && <p className="field-error">{errors.form}</p>}

          <button className="btn-primary w-full py-3.5" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {isNew ? 'Create account' : step === 'otp' ? 'Verify & continue' : otpOn ? 'Send code' : 'Continue'}
          </button>
        </form>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Your details stay private and are never shared with owners.
        </p>
      </div>
    </div>
  )
}

function FieldBox({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="field-label">
        {label}
        {required && <span className="text-gold-600">*</span>}
      </span>
      {children}
      {error && <p className="field-error mt-1.5">{error}</p>}
    </div>
  )
}

function EmailField({ value, onChange, error, hint }: { value: string; onChange: (v: string) => void; error?: string; hint: string }) {
  return (
    <FieldBox label="Email address" required error={error}>
      <div className="relative">
        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          className={cn('input pl-10', error && 'border-red-400')}
          type="email"
          inputMode="email"
          autoComplete="email"
          maxLength={160}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="you@example.com"
          aria-invalid={!!error}
        />
      </div>
      {!error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </FieldBox>
  )
}

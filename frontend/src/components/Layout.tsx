/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { ANNOUNCEMENT_HEIGHT, Header, useAnnouncement } from './Header'
import { Footer } from './Footer'
import { AuthModal } from './AuthModal'
import { Spinner } from './ui'
import { ErrorBoundary } from './ErrorBoundary'
import { useMeta } from '../lib/queries'

export function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

export function PageFallback() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <Spinner className="h-7 w-7" />
    </div>
  )
}

function WhatsAppButton() {
  const { data } = useMeta()
  const n = data?.contact?.whatsapp_number?.replace(/\D/g, '')
  const { pathname } = useLocation()
  if (!n) return null
  const onDetail = pathname.startsWith('/property/')
  return (
    <a
      href={`https://wa.me/${n}?text=${encodeURIComponent('Hello Prabha Landmarks, I would like to know more about your properties.')}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className={`fixed right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lift transition hover:scale-105 sm:right-6 ${onDetail ? 'bottom-24 lg:bottom-6' : 'bottom-5 sm:bottom-6'}`}
    >
      <svg viewBox="0 0 32 32" className="h-7 w-7" fill="currentColor" aria-hidden>
        <path d="M16.04 3C9.4 3 4 8.33 4 14.9c0 2.3.67 4.44 1.83 6.26L4 29l8.06-1.78a12.2 12.2 0 0 0 3.98.66C22.68 27.88 28 22.55 28 15.98 28 9.4 22.68 3 16.04 3Zm0 22.62c-1.27 0-2.5-.24-3.66-.7l-.26-.1-4.78 1.05 1.07-4.53-.17-.27a9.6 9.6 0 0 1-1.6-5.17c0-5.33 4.06-9.66 9.4-9.66 5.24 0 9.5 4.36 9.5 9.74 0 5.38-4.26 9.64-9.5 9.64Zm5.3-7.24c-.29-.15-1.72-.85-1.98-.95-.27-.1-.46-.15-.66.15-.19.29-.75.94-.92 1.13-.17.2-.34.22-.63.07-.29-.14-1.22-.45-2.33-1.43a8.7 8.7 0 0 1-1.6-2c-.17-.3-.02-.45.13-.6.13-.13.29-.34.44-.51.14-.17.19-.3.29-.49.1-.2.05-.37-.03-.52-.07-.14-.65-1.57-.9-2.15-.23-.56-.47-.49-.65-.5h-.55c-.2 0-.51.08-.78.37-.27.3-1.02 1-1.02 2.42 0 1.43 1.05 2.81 1.2 3 .14.2 2.06 3.15 5 4.42.7.3 1.24.48 1.66.61.7.22 1.34.19 1.84.12.56-.08 1.72-.7 1.97-1.38.24-.68.24-1.26.17-1.38-.08-.12-.27-.2-.56-.34Z" />
      </svg>
    </a>
  )
}

export function PublicLayout() {
  const ann = useAnnouncement()
  return (
    <>
      <ScrollToTop />
      <Header />
      {/* keeps page content clear of the announcement strip inside the fixed header */}
      {ann.visible && <div aria-hidden style={{ height: ANNOUNCEMENT_HEIGHT }} className="bg-ink-950" />}
      <main className="min-h-[70vh]">
        {/* page-level boundary keeps the header and footer usable if a page fails */}
        <ErrorBoundary resetKey={useLocation().pathname}>
          <Suspense fallback={<PageFallback />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <WhatsAppButton />
      <AuthModal />
    </>
  )
}

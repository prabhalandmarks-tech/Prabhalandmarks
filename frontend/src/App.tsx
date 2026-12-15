/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { lazy, Suspense } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { PageFallback, PublicLayout } from './components/Layout'

import { loadHome, loadListing, loadPropertyDetail, preloadLikelyPages } from './routes'

const Home = lazy(loadHome)
const Listing = lazy(loadListing)
const PropertyDetail = lazy(loadPropertyDetail)
const About = lazy(() => import('./pages/About'))
const Contact = lazy(() => import('./pages/Contact'))
const Account = lazy(() => import('./pages/Account'))
const Legal = lazy(() => import('./pages/Legal'))
const Unsubscribe = lazy(() => import('./pages/Unsubscribe'))
const Pricing = lazy(() => import('./pages/Pricing'))
const SellerListing = lazy(() => import('./pages/SellerListing'))
const NotFound = lazy(() => import('./pages/NotFound'))
const AdminApp = lazy(() => import('./admin/AdminApp'))

if (typeof window !== 'undefined') preloadLikelyPages()

export default function App() {
  const { pathname } = useLocation()
  return (
    <ErrorBoundary resetKey={pathname}>
    <Suspense fallback={<PageFallback />}>
    <Routes>
      <Route path="/admin/*" element={<AdminApp />} />
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="sales" element={<Listing division="SALES" />} />
        <Route path="rentals" element={<Listing division="RENTALS" />} />
        <Route path="property/:code" element={<PropertyDetail />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="account" element={<Account />} />
        <Route path="account/listings/new" element={<SellerListing />} />
        <Route path="account/listings/:id/edit" element={<SellerListing />} />
        <Route path="pricing" element={<Pricing />} />
        <Route path="privacy" element={<Legal kind="privacy" />} />
        <Route path="terms" element={<Legal kind="terms" />} />
        <Route path="refunds" element={<Legal kind="refunds" />} />
        <Route path="unsubscribe" element={<Unsubscribe />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </Suspense>
    </ErrorBoundary>
  )
}

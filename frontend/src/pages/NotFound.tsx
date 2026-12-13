/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { Link } from 'react-router-dom'
import { usePageMeta } from '../lib/seo'

export default function NotFound() {
  usePageMeta('Page not found', undefined, { noindex: true })
  return (
    <div className="container-x grid min-h-[70vh] place-items-center pt-24 text-center">
      <div>
        <p className="font-display text-8xl text-gold-500">404</p>
        <h1 className="mt-4 text-3xl">This page could not be found</h1>
        <p className="mt-2 text-muted">The link may be broken or the page may have moved.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/" className="btn-primary">Go home</Link>
          <Link to="/sales" className="btn-outline">Browse properties</Link>
        </div>
      </div>
    </div>
  )
}

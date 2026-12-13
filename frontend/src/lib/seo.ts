/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { useEffect } from 'react'

const SITE = 'Prabha Landmarks'
const DEFAULT_DESC =
  'Buy, sell and rent verified homes, villas, open plots, offices and shops with Prabha Landmarks. HMDA, DTCP and RERA approved properties across Hyderabad.'

function setMeta(name: string, content: string | null) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
  if (content === null) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('meta')
    el.name = name
    document.head.appendChild(el)
  }
  el.content = content
}

/** Sets the tab title, meta description and (optionally) noindex for the current page. */
export function usePageMeta(title: string | null, description?: string, opts: { noindex?: boolean } = {}) {
  const { noindex = false } = opts
  useEffect(() => {
    if (title === null) return
    document.title = title ? `${title} | ${SITE}` : `${SITE} | Property Sales & Rentals in Hyderabad`
    setMeta('description', description ?? DEFAULT_DESC)
    setMeta('robots', noindex ? 'noindex' : null)
    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (canonical) canonical.href = location.origin + location.pathname
  }, [title, description, noindex])
}

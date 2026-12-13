/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
/** Page bundles, loaded on demand. Shared so the app can fetch them ahead of a click. */
export const loadHome = () => import('./pages/Home')
export const loadListing = () => import('./pages/Listing')
export const loadPropertyDetail = () => import('./pages/PropertyDetail')

/** After the first page is shown, quietly fetch the pages visitors open next. */
export function preloadLikelyPages() {
  const run = () => {
    loadListing()
    loadPropertyDetail()
  }
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 3000 })
  else setTimeout(run, 1500)
}

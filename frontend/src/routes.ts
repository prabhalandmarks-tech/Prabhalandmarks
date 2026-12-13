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

/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { Component, type ErrorInfo, type ReactNode } from 'react'

const RELOAD_FLAG = 'pl.chunk-reload'

function isStaleChunk(error: Error) {
  // After a new deploy, an open tab may ask for page code that no longer exists.
  return /dynamically imported module|Importing a module script failed|Failed to fetch dynamically|ChunkLoadError/i.test(
    `${error.name} ${error.message}`,
  )
}

/**
 * Catches rendering errors so visitors see a friendly message instead of a blank page.
 * Pass a changing `resetKey` (e.g. the URL) to clear the error after navigation.
 */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { error: Error | null; key?: string }> {
  state: { error: Error | null; key?: string } = { error: null, key: this.props.resetKey }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  static getDerivedStateFromProps(props: { resetKey?: string }, state: { error: Error | null; key?: string }) {
    if (props.resetKey !== state.key) return { error: null, key: props.resetKey }
    return null
  }

  componentDidMount() {
    // The page loaded fine, so allow one automatic reload again for a future deploy.
    setTimeout(() => sessionStorage.removeItem(RELOAD_FLAG), 10_000)
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (isStaleChunk(error) && !sessionStorage.getItem(RELOAD_FLAG)) {
      sessionStorage.setItem(RELOAD_FLAG, '1')
      window.location.reload()
      return
    }
    console.error('Page error', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="grid min-h-[70vh] place-items-center px-6 pt-24 text-center">
        <div className="max-w-md">
          <p className="font-display text-5xl text-gold-500">Oops</p>
          <h1 className="mt-3 text-2xl font-medium">Something went wrong on this page</h1>
          <p className="mt-2 text-sm text-muted">
            Please try again. If it keeps happening, call or WhatsApp us and we will help you right away.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              className="btn-primary"
              onClick={() => {
                sessionStorage.removeItem(RELOAD_FLAG)
                window.location.reload()
              }}
            >
              Reload page
            </button>
            <a href="/" className="btn-outline">
              Go home
            </a>
          </div>
        </div>
      </div>
    )
  }
}

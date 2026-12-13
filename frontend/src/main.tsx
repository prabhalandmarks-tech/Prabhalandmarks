/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './lib/auth'
import { ToastProvider } from './lib/toast'
import { ApiError } from './lib/api'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)

// Let the brand intro (index.html) play for about two seconds, then lift it like a curtain.
const intro = document.getElementById('intro')
if (intro) {
  if (document.documentElement.classList.contains('no-intro')) intro.remove()
  else {
    window.setTimeout(() => {
      intro.classList.add('intro-out')
      try {
        sessionStorage.setItem('pl.intro', '1')
      } catch {
        /* private mode: the intro may show again, which is fine */
      }
      window.setTimeout(() => intro.remove(), 900)
    }, Math.max(250, 2300 - performance.now()))
  }
}

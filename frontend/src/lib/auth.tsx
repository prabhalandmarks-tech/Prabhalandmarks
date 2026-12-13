/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ADMIN_TOKEN_KEY, USER_TOKEN_KEY, api, onUnauthorized } from './api'
import type { User } from './types'

const USER_KEY = 'pl.user'
const ADMIN_KEY = 'pl.admin'

interface AuthState {
  user: User | null
  admin: User | null
  signIn: (token: string, user: User) => void
  signInAdmin: (token: string, user: User) => void
  signOut: () => void
  signOutAdmin: () => void
  updateUser: (u: User) => void
  /** Opens the sign-in modal; resolves true once the user is signed in. */
  requireAuth: (reason?: string) => Promise<boolean>
  authPrompt: { open: boolean; reason?: string }
  closeAuthPrompt: (success: boolean) => void
}

const AuthContext = createContext<AuthState | null>(null)

function read(key: string): User | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

let pendingResolve: ((ok: boolean) => void) | null = null

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [user, setUser] = useState<User | null>(() => (localStorage.getItem(USER_TOKEN_KEY) ? read(USER_KEY) : null))
  const [admin, setAdmin] = useState<User | null>(() => (localStorage.getItem(ADMIN_TOKEN_KEY) ? read(ADMIN_KEY) : null))
  const [authPrompt, setAuthPrompt] = useState<{ open: boolean; reason?: string }>({ open: false })

  const signIn = useCallback((token: string, u: User) => {
    localStorage.setItem(USER_TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(u))
    setUser(u)
  }, [])

  const signOut = useCallback(() => {
    localStorage.removeItem(USER_TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setUser(null)
    qc.removeQueries({ queryKey: ['me'] })
  }, [qc])

  const signInAdmin = useCallback((token: string, u: User) => {
    localStorage.setItem(ADMIN_TOKEN_KEY, token)
    localStorage.setItem(ADMIN_KEY, JSON.stringify(u))
    setAdmin(u)
  }, [])

  const signOutAdmin = useCallback(() => {
    localStorage.removeItem(ADMIN_TOKEN_KEY)
    localStorage.removeItem(ADMIN_KEY)
    setAdmin(null)
    qc.removeQueries({ queryKey: ['admin'] })
  }, [qc])

  const updateUser = useCallback((u: User) => {
    localStorage.setItem(USER_KEY, JSON.stringify(u))
    setUser(u)
  }, [])

  useEffect(
    () =>
      onUnauthorized((scope) => {
        if (scope === 'admin') signOutAdmin()
        else signOut()
      }),
    [signOut, signOutAdmin],
  )

  // refresh the profile in the background so stale localStorage data heals itself
  useEffect(() => {
    if (!localStorage.getItem(USER_TOKEN_KEY)) return
    api<User>('/api/me')
      .then(updateUser)
      .catch(() => {})
  }, [updateUser])

  const requireAuth = useCallback(
    (reason?: string) => {
      if (localStorage.getItem(USER_TOKEN_KEY)) return Promise.resolve(true)
      setAuthPrompt({ open: true, reason })
      return new Promise<boolean>((resolve) => {
        pendingResolve = resolve
      })
    },
    [],
  )

  const closeAuthPrompt = useCallback((success: boolean) => {
    setAuthPrompt({ open: false })
    pendingResolve?.(success)
    pendingResolve = null
  }, [])

  const value = useMemo(
    () => ({ user, admin, signIn, signInAdmin, signOut, signOutAdmin, updateUser, requireAuth, authPrompt, closeAuthPrompt }),
    [user, admin, signIn, signInAdmin, signOut, signOutAdmin, updateUser, requireAuth, authPrompt, closeAuthPrompt],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

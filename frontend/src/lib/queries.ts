/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import { useAuth } from './auth'
import type { Division, Meta, Page, PlansResponse, Post, PropertyCard, PropertyDetail, PublicReviews, RecentDeals } from './types'

export function useMeta() {
  return useQuery({
    queryKey: ['meta'],
    queryFn: () => api<Meta>('/api/public/meta'),
    staleTime: 5 * 60_000,
  })
}

/** Recently sold (SALES) or rented-out (RENTALS) listings. */
export function useRecentDeals(division: Division) {
  return useQuery({
    queryKey: ['recent-deals', division],
    queryFn: () => api<RecentDeals>('/api/public/recent-deals', { query: { division } as never }),
    staleTime: 5 * 60_000,
  })
}

/** Plans for property owners (Bronze, Silver, Gold...) and whether online payment is set up. */
export function usePlans() {
  return useQuery({
    queryKey: ['plans'],
    queryFn: () => api<PlansResponse>('/api/public/plans'),
    staleTime: 10 * 60_000,
  })
}

/** Published offers and updates, newest first. */
export function usePosts() {
  return useQuery({
    queryKey: ['posts'],
    queryFn: () => api<Post[]>('/api/public/posts'),
    staleTime: 5 * 60_000,
  })
}

/** Published customer reviews with the average rating. */
export function useReviews() {
  return useQuery({
    queryKey: ['reviews'],
    queryFn: () => api<PublicReviews>('/api/public/reviews'),
    staleTime: 5 * 60_000,
  })
}

export type ListingQuery = Record<string, string | string[] | number | boolean | undefined>

export function useProperties(query: ListingQuery, enabled = true) {
  return useQuery({
    queryKey: ['properties', query],
    queryFn: ({ signal }) => api<Page<PropertyCard>>('/api/public/properties', { query: query as never, signal }),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    enabled,
  })
}

const propertyQuery = (code: string) => ({
  queryKey: ['property', code],
  queryFn: () => api<PropertyDetail>(`/api/public/properties/${code}`),
  staleTime: 60_000,
})

export function useProperty(code: string | undefined) {
  return useQuery({ ...propertyQuery(code ?? ''), enabled: !!code })
}

/**
 * Starts loading a property page when the visitor points at (or touches) its card,
 * so the page usually opens instantly on click.
 */
export function usePrefetchProperty() {
  const qc = useQueryClient()
  return (code: string) => {
    qc.prefetchQuery(propertyQuery(code))
    import('../pages/PropertyDetail')
  }
}

/** Loads the next results page in the background so "Next" is instant. */
export function usePrefetchListing() {
  const qc = useQueryClient()
  return (query: ListingQuery) =>
    qc.prefetchQuery({
      queryKey: ['properties', query],
      queryFn: ({ signal }) => api<Page<PropertyCard>>('/api/public/properties', { query: query as never, signal }),
      staleTime: 60_000,
    })
}

export function useSimilar(code: string | undefined) {
  return useQuery({
    queryKey: ['similar', code],
    queryFn: () => api<PropertyCard[]>(`/api/public/properties/${code}/similar`),
    enabled: !!code,
    staleTime: 5 * 60_000,
  })
}

export function useSavedIds() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['me', 'saved-ids', user?.id],
    queryFn: () => api<number[]>('/api/me/saved/ids'),
    enabled: !!user,
    staleTime: 60_000,
  })
}

/** Heart toggle with optimistic update. Prompts sign-in when needed. */
export function useToggleSave() {
  const qc = useQueryClient()
  const { user, requireAuth } = useAuth()
  const m = useMutation({
    mutationFn: ({ id, save }: { id: number; save: boolean }) =>
      api<void>(`/api/me/saved/${id}`, { method: save ? 'PUT' : 'DELETE' }),
    onMutate: async ({ id, save }) => {
      const key = ['me', 'saved-ids', user?.id]
      await qc.cancelQueries({ queryKey: key })
      const prev = qc.getQueryData<number[]>(key)
      qc.setQueryData<number[]>(key, (old = []) => (save ? [...old, id] : old.filter((x) => x !== id)))
      return { prev, key }
    },
    onError: (_e, _v, ctx) => ctx && qc.setQueryData(ctx.key, ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: ['me'] }),
  })
  return async (id: number, save: boolean) => {
    const ok = await requireAuth('Sign in to save properties to your shortlist.')
    if (ok) m.mutate({ id, save })
  }
}

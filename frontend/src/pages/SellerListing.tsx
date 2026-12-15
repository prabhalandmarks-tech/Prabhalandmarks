/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { lazy } from 'react'
import { UserRound } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { usePageMeta } from '../lib/seo'
import { EmptyState } from '../components/ui'

const PropertyWizard = lazy(() => import('../admin/PropertyWizard'))

/** An owner adds or edits their own listing with the same form the team uses. */
export default function SellerListing() {
  const { user, requireAuth } = useAuth()
  usePageMeta('My listing', undefined, { noindex: true })
  if (!user) {
    return (
      <div className="container-x pb-10 pt-36">
        <EmptyState icon={<UserRound className="h-6 w-6" />} title="Sign in to list your property" body="Use the account you bought your plan with."
          action={<button className="btn-primary" onClick={() => requireAuth()}>Login / Register</button>} />
      </div>
    )
  }
  return <PropertyWizard seller />
}

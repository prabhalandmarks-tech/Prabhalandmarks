/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { usePageMeta } from '../lib/seo'

export default function Legal({ kind }: { kind: 'privacy' | 'terms' }) {
  const privacy = kind === 'privacy'
  usePageMeta(privacy ? 'Privacy policy' : 'Terms of use')
  return (
    <div className="container-x max-w-3xl pb-10 pt-36">
      <p className="eyebrow">Legal</p>
      <h1 className="mt-3 text-4xl font-medium">{privacy ? 'Privacy policy' : 'Terms of use'}</h1>
      <p className="mt-2 text-sm text-muted">This is a starter text. Have it reviewed by your legal advisor before launch.</p>
      <div className="prose-pl mt-8 text-[15px]">
        {privacy ? (
          <>
            <p>We collect your name, mobile number and email address when you register, and the properties you save or enquire about. We use this only to respond to your enquiries and improve our service.</p>
            <p>Property owners' contact details are never published. Your details are shared with a property owner only with your consent, to arrange a site visit or transaction.</p>
            <p>We do not sell personal data. You can update your profile at any time from My Account, or ask us to delete your account by contacting us.</p>
          </>
        ) : (
          <>
            <p>Listings on Prabha Landmarks are published by our team after verification. Prices, availability and specifications can change; please confirm details with our advisor before making decisions.</p>
            <p>Submitting an enquiry does not create a binding agreement. Transactions are subject to separate written agreements between the parties.</p>
            <p>You agree not to misuse the website, scrape listings, or submit false information.</p>
          </>
        )}
      </div>
    </div>
  )
}

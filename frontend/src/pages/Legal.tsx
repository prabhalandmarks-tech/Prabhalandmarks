/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
import { Link } from 'react-router-dom'
import { usePageMeta } from '../lib/seo'

type Kind = 'privacy' | 'terms' | 'refunds'
const TITLE: Record<Kind, string> = { privacy: 'Privacy policy', terms: 'Terms of use', refunds: 'Cancellation & refund policy' }

export default function Legal({ kind }: { kind: Kind }) {
  usePageMeta(TITLE[kind])
  return (
    <div className="container-x max-w-3xl pb-10 pt-36">
      <p className="eyebrow">Legal</p>
      <h1 className="mt-3 text-4xl font-medium">{TITLE[kind]}</h1>
      <p className="mt-2 text-sm text-muted">This is a starter text. Have it reviewed by your legal advisor before launch.</p>
      <div className="prose-pl mt-8 text-[15px]">
        {kind === 'privacy' && (
          <>
            <p>We collect your name, mobile number and email address when you register, and the properties you save or enquire about. We use this only to respond to your enquiries and improve our service.</p>
            <p>Property owners' contact details are not published unless the owner chooses to show them on their listing. Your details are shared with a property owner only with your consent, to arrange a site visit or transaction.</p>
            <p>Payments for owner plans are processed by Razorpay. We receive the payment reference and method, never your card, UPI PIN or bank login.</p>
            <p>We do not sell personal data. You can update your profile at any time from My Account, or ask us to delete your account by contacting us.</p>
          </>
        )}
        {kind === 'terms' && (
          <>
            <p>Listings on Prabha Landmarks are checked by our team before they are published. Prices, availability and specifications can change; please confirm details with our advisor before making decisions.</p>
            <p>Submitting an enquiry does not create a binding agreement. Transactions are subject to separate written agreements between the parties.</p>
            <p><b>Owner plans.</b> Property owners, builders and agents may buy a plan to list their own properties. The owner confirms they have the right to sell or let the property and that the details and photos are true. We may edit, reject or remove a listing that is misleading, duplicated or unlawful. A plan allows the number of listings and the period shown when it was bought; listings go offline when the plan ends and come back when it is renewed.</p>
            <p>You agree not to misuse the website, scrape listings, or submit false information.</p>
          </>
        )}
        {kind === 'refunds' && (
          <>
            <p><b>What you buy.</b> Owner plans (Bronze, Silver, Gold and others) are a digital service: the right to list properties on prabhalandmarks.com for the period shown. Nothing is shipped; the plan starts as soon as your payment is confirmed and a receipt is emailed to you.</p>
            <p><b>Cancellation.</b> You can stop using a plan at any time by deleting your listings. A plan is not renewed automatically, so there is nothing to cancel for future periods.</p>
            <p><b>Refunds.</b> If you have not published any listing yet, you can ask for a full refund within 7 days of payment. If we reject your listing and you choose not to correct it, we refund the plan in full. Once a listing has been live, the plan is not refundable for the unused period.</p>
            <p><b>Failed or double payments.</b> If money was deducted but your plan did not start, or you were charged twice, the extra amount is refunded in full. Razorpay usually returns failed payments automatically within 5–7 working days.</p>
            <p><b>How to ask.</b> <Link to="/contact" className="font-semibold underline">Contact us</Link> with your registered mobile number and the payment ID from your receipt. Approved refunds go back to the original payment method within 5–7 working days.</p>
          </>
        )}
      </div>
    </div>
  )
}

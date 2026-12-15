/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
export type Division = 'SALES' | 'RENTALS'
export type Category = 'RESIDENTIAL' | 'COMMERCIAL'
export type ListingStatus = 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED'
export type Availability = 'AVAILABLE' | 'UNDER_OFFER' | 'SOLD' | 'RENTED' | 'COMING_SOON'
export type Furnishing = 'UNFURNISHED' | 'SEMI_FURNISHED' | 'FULLY_FURNISHED'
export type ConstructionStatus = 'READY_TO_MOVE' | 'UNDER_CONSTRUCTION' | 'NEW_LAUNCH'
export type AreaUnit = 'SQFT' | 'SQYD' | 'SQM' | 'ACRE' | 'GUNTA'
export type Role = 'USER' | 'STAFF' | 'ADMIN' | 'SUPER_ADMIN'
export type ReviewStatus = 'APPROVED' | 'PENDING' | 'REJECTED'

export interface Page<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface PropertyType {
  id: number
  division: Division
  category: Category
  code: string
  label: string
  description: string | null
  hasRooms: boolean
  isLand: boolean
  isOffice: boolean
  active: boolean
  sortOrder: number
  /** Extra fields the admin defined for this type */
  fields: CustomField[]
}

export type CustomFieldKind = 'TEXT' | 'NUMBER' | 'YES_NO' | 'SELECT'

export interface CustomField {
  /** Empty for a field not yet saved */
  key: string
  label: string
  type: CustomFieldKind
  options: string[]
  unit: string | null
  required: boolean
  /** Offered as a filter on the search pages (Yes/No and list fields) */
  filterable: boolean
}

export interface CustomFieldValue {
  key: string
  label: string
  type: CustomFieldKind
  value: string
  unit: string | null
}

export interface PropertyCard {
  id: number
  code: string
  title: string
  division: Division
  category: Category
  propertyType: string
  propertyTypeLabel: string
  locality: string | null
  city: string | null
  price: number | null
  priceNegotiable: boolean
  securityDeposit: number | null
  area: number | null
  areaUnit: AreaUnit | null
  bedrooms: number | null
  bathrooms: number | null
  furnishing: Furnishing | null
  availability: Availability
  constructionStatus: ConstructionStatus | null
  approvalAuthority: string | null
  featured: boolean
  status: ListingStatus
  coverImage: string | null
  imageCount: number
  highlights: string[]
  viewCount: number
  publishedAt: string | null
  updatedAt: string | null
  reviewStatus: ReviewStatus
  hasPendingChanges: boolean
}

export interface PropertyImage {
  id: number | null
  url: string
  caption: string | null
  cover: boolean
}

export interface PropertyDetail {
  id: number
  code: string
  title: string
  description: string | null
  division: Division
  category: Category
  propertyType: string
  propertyTypeLabel: string
  hasRooms: boolean
  isLand: boolean
  isOffice: boolean
  status: ListingStatus
  availability: Availability
  featured: boolean
  locality: string | null
  address: string | null
  city: string | null
  state: string | null
  pincode: string | null
  latitude: number | null
  longitude: number | null
  price: number | null
  priceNegotiable: boolean
  area: number | null
  areaUnit: AreaUnit | null
  plotArea: number | null
  builtUpArea: number | null
  plotDimensions: string | null
  bedrooms: number | null
  bathrooms: number | null
  balconies: number | null
  floors: number | null
  floorNumber: number | null
  facing: string | null
  constructionStatus: ConstructionStatus | null
  possessionDate: string | null
  ageYears: number | null
  officeConfig: string | null
  parking: string | null
  securityDeposit: number | null
  maintenanceCharges: number | null
  furnishing: Furnishing | null
  leaseDurationMonths: number | null
  availableFrom: string | null
  tenantPreference: string | null
  approvalAuthority: string | null
  approvalType: string | null
  approvalNumber: string | null
  reraNumber: string | null
  documentationDetails: string | null
  images: PropertyImage[]
  amenities: string[]
  highlights: string[]
  customFields: CustomFieldValue[]
  customValues: Record<string, string>
  viewCount: number
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  reviewStatus: ReviewStatus | null
  reviewNote: string | null
  submittedAt: string | null
  ownerName: string | null
  ownerPhone: string | null
  ownerEmail: string | null
  ownerContactPublic: boolean
  /** A staff edit waiting for approval (console only), in the same shape the wizard saves. */
  pendingChanges: Record<string, unknown> | null
}

export interface Meta {
  types: PropertyType[]
  amenities: string[]
  approvals: string[]
  stats: {
    sales: number
    rentals: number
    residential: number
    commercial: number
    locations: { locality: string; city: string; count: number }[]
  }
  contact: Record<string, string>
}

export interface User {
  id: number
  fullName: string
  mobile: string | null
  email: string
  role: Role
  active: boolean
  createdAt: string
  lastLoginAt: string | null
  interest?: UserInterest | null
  whatsappOptIn?: boolean
}

export type UserInterest = 'BUY' | 'RENT' | 'SELL' | 'LET_OUT'

export type EnquiryStatus = 'NEW' | 'CONTACTED' | 'SITE_VISIT' | 'CLOSED'
export type NotificationStatus = 'PENDING' | 'SENT' | 'FAILED' | 'SKIPPED'

export interface AdminEnquiry {
  id: number
  type: 'PROPERTY' | 'GENERAL'
  name: string
  mobile: string
  email: string
  message: string | null
  status: EnquiryStatus
  adminNote: string | null
  notificationStatus: NotificationStatus
  notificationError: string | null
  userId: number | null
  property: {
    id: number
    code: string
    title: string
    division: Division
    category: Category
    propertyType: string
    locality: string | null
    city: string | null
    coverImage: string | null
  } | null
  createdAt: string
  updatedAt: string
}

export interface MyEnquiry {
  id: number
  message: string | null
  status: EnquiryStatus
  createdAt: string
  property: PropertyCard | null
}

export interface AuditEntry {
  id: number
  actorId: number | null
  actorName: string | null
  action: string
  entityType: string | null
  entityId: string | null
  details: string | null
  ip: string | null
  createdAt: string
}

export interface Dashboard {
  salesTotal: number
  rentalsTotal: number
  residential: number
  commercial: number
  published: number
  drafts: number
  unpublished: number
  featured: number
  enquiriesTotal: number
  enquiriesNew: number
  enquiriesThisWeek: number
  customers: number
  enquiryTrend: { date: string; count: number }[]
  recentProperties: PropertyCard[]
  recentEnquiries: AdminEnquiry[]
  recentActivity: AuditEntry[]
  emailConfigured: boolean
  pendingApprovals: number
}

export interface ReviewItem {
  property: PropertyCard
  submittedBy: string
  submittedAt: string | null
  liveEdit: boolean
}

export interface Staff {
  id: number
  fullName: string
  email: string
  mobile: string
  designation: string | null
  employeeCode: string | null
  panNumber: string | null
  aadhaarLast4: string | null
  address: string | null
  joinedOn: string | null
  active: boolean
  lastLoginAt: string | null
  createdAt: string
  listings: number
  pending: number
}

export interface Analytics {
  generatedAt: string
  days: { date: string; sales: number; rentals: number; general: number; signups: number }[]
  enquiries30: number
  enquiriesPrev30: number
  signups30: number
  signupsPrev30: number
  totalViews: number
  publishedListings: number
  pendingApprovals: number
  enquiryPipeline: { key: string; label: string; value: number }[]
  listingsByDivision: { division: Division; published: number; drafts: number; unpublished: number }[]
  propertyTypes: { key: string; label: string; value: number }[]
  hotLocalities: { key: string; label: string; value: number }[]
  topViewed: { id: number; code: string; title: string; division: Division; locality: string | null; coverImage: string | null; views: number; enquiries: number }[]
  staff: { id: number; name: string; active: boolean; listings: number; published: number; pending: number; rejected: number }[]
}

/** A listing marked SOLD or RENTED, with when that happened. */
export interface RecentDeal {
  property: PropertyCard
  closedAt: string
}

export interface RecentDeals {
  total: number
  items: RecentDeal[]
}

export interface Review {
  id: number
  customerName: string
  dealLabel: string | null
  division: Division | null
  rating: number
  body: string
  propertyCode: string | null
  published: boolean
  createdAt: string
}

export interface PublicReviews {
  total: number
  average: number
  items: Review[]
}

/** An offer or update from the admin (home page "Offers & updates", optionally emailed to customers). */
export interface Post {
  id: number
  title: string
  body: string
  imageUrl: string | null
  ctaLabel: string | null
  ctaUrl: string | null
  tag: string | null
  published: boolean
  emailedAt: string | null
  emailSent: number
  emailFailed: number
  sending: boolean
  createdAt: string
}

export type PlanTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM'

/** A paid plan that lets a property owner list on the website. */
export interface Plan {
  id: number
  name: string
  tagline: string | null
  tier: PlanTier
  priceRupees: number
  durationDays: number
  maxListings: number
  features: string[]
  popular: boolean
  active: boolean
  sortOrder: number
}

export interface PlansResponse {
  plans: Plan[]
  paymentsReady: boolean
}

export type SubscriptionStatus = 'PENDING' | 'ACTIVE' | 'EXPIRED' | 'FAILED'

export interface Subscription {
  id: number
  planId: number | null
  planName: string
  tier: PlanTier
  amountRupees: number
  maxListings: number
  durationDays: number
  status: SubscriptionStatus
  orderId: string | null
  paymentId: string | null
  method: string | null
  startsAt: string | null
  endsAt: string | null
  paidAt: string | null
  createdAt: string
}

export interface MySubscription {
  active: Subscription | null
  listingsUsed: number
  history: Subscription[]
}

export interface Checkout {
  subscriptionId: number
  orderId: string
  amountPaise: number
  currency: string
  keyId: string
  planName: string
  name: string
  email: string
  mobile: string
}

export interface AdminSubscription extends Subscription {
  userId: number
  userName: string
  userEmail: string | null
  userMobile: string | null
}

export interface RevenueSummary {
  activeSubscribers: number
  revenueRupees: number
  revenueThisMonthRupees: number
  paidCount: number
}

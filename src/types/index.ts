/**
 * Domain types for Ride to Road.
 *
 * These mirror the shape the future MongoDB collections / Admin panel
 * will return, so UI components never need to change when the data
 * source moves from static demo files to the API.
 */

export type CarCategory = "hatchback" | "sedan" | "suv" | "luxury";
export type Transmission = "Manual" | "Automatic";
export type FuelType = "Petrol" | "Diesel" | "CNG" | "Electric";

export interface HomeDelivery {
  available: boolean;
  price: number;
}

export interface Car {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: CarCategory;
  transmission: Transmission;
  fuel: FuelType;
  seats: number;
  pricePerDay: number;
  pricePerHour?: number;
  image: string;
  imageAlt?: string;
  tag?: string;
  status?: "AVAILABLE" | "BOOKED" | "MAINTENANCE" | "INACTIVE";
  available?: boolean;
  homeDelivery?: HomeDelivery;
}

export interface Location {
  id: string;
  slug: string;
  city: string;
  region: string;
  image: string;
  /** Searching this city lists the whole fleet. */
  showAllCars?: boolean;
}

export interface Journey {
  id: string;
  slug: string;
  from: string;
  to: string;
  distanceKm: number;
  driveTime: string;
  highlight: string;
  image: string;
}

export interface Offer {
  id: string;
  code?: string;
  eyebrow: string;
  title: string;
  description: string;
  terms: string;
  image: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface Testimonial {
  id: string;
  name: string;
  location: string;
  rating: number;
  quote: string;
  car?: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  image: string;
  imageAlt?: string;
  readTime: string;
  publishedAt: string;
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
}

export interface NavItem {
  label: string;
  href: string;
}

export interface CarDetail extends Car {
  _id: string;
  model: string;
  weeklyPrice?: number;
  monthlyPrice?: number;
  securityDeposit?: number;
  /** ₹ per km beyond the included km allowance. */
  extraKmRate?: number;
  /** Km included per completed 24 hours (from booking settings). */
  kmPerDay?: number;
  description?: string;
  features: string[];
  specifications: { label: string; value: string }[];
  gallery: string[];
  /** Alt text per gallery image (same order as `gallery`). */
  galleryAlts?: string[];
  location: Location | string;
  /** Offered in every city. */
  allCities?: boolean;
  /** Extra city (location) ids the car is offered in, besides `location`. */
  cities?: string[];
  status: "AVAILABLE" | "BOOKED" | "MAINTENANCE" | "INACTIVE";
  isFeatured: boolean;
  seo?: CarSeo;
}

export type BookingStatus =
  | "PAYMENT_PENDING"
  | "PAYMENT_FAILED"
  | "CONFIRMED"
  | "CAR_ASSIGNED"
  | "ACTIVE"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentStatus = "PENDING" | "PARTIALLY_PAID" | "PAID" | "FAILED" | "REFUNDED" | "NOT_APPLICABLE";

/** Customer-facing wording for payment statuses. */
export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Pending",
  PARTIALLY_PAID: "Partially Paid",
  PAID: "Fully Paid",
  FAILED: "Not verified",
  REFUNDED: "Refunded",
  NOT_APPLICABLE: "—",
};

export type OnlinePaymentMethod = "UPI" | "BANK_TRANSFER" | "CARD" | "OTHER";

export const ONLINE_METHOD_LABELS: Record<OnlinePaymentMethod, string> = {
  UPI: "UPI",
  BANK_TRANSFER: "Bank Transfer",
  CARD: "Card",
  OTHER: "Other online",
};

export interface PaymentCollection {
  _id: string;
  mode: "CASH" | "ONLINE";
  method?: OnlinePaymentMethod;
  amount: number;
  reference?: string;
  receivedAt: string;
  note?: string;
  /** Populated with the admin's name on admin endpoints. */
  recordedBy?: { _id: string; name: string } | string;
  createdAt: string;
}

export interface DocumentNumbers {
  aadhaar?: string;
  drivingLicence?: string;
  pan?: string;
}

/** Km driven, extra-km and other charges recorded when a booking is closed. */
export interface BookingClosure {
  closedAt: string;
  odometerStart?: number;
  odometerEnd?: number;
  kmDriven: number;
  includedKm: number;
  extraKm: number;
  extraKmCharge: number;
  otherCharges: number;
  otherChargesNote?: string;
  notes?: string;
  closedBy?: { _id: string; name: string } | string;
}

/** Figures computed by the API for a booking — the single source for every screen and the PDF. */
export interface BookingDamage {
  _id: string;
  partyDescription: string;
  amount: number;
  createdAt: string;
}

export interface BookingChallan {
  _id: string;
  challanNumber: string;
  challanDate: string;
  amount: number;
  createdAt: string;
}

export interface DepositRefund {
  amount: number;
  refundedAt: string;
  mode: "CASH" | "ONLINE";
  reference?: string;
  note?: string;
}

export interface KmAdjustment {
  km: number;
  reason: string;
  adjustedAt: string;
}

export interface Invoice {
  number: string;
  issuedAt: string;
  revised: boolean;
  company: { name: string; phone?: string; email?: string; address?: string };
  customer: { name: string; mobile: string; email?: string; address?: string };
  booking: {
    bookingId: string;
    car: string;
    registrationNumber?: string;
    pickupAt: string;
    dropAt: string;
    closedAt?: string;
    pickup: string;
    drop: string;
    source?: string;
    destination?: string;
    kmDriven?: number;
    includedKm?: number;
    kmAdjustment?: number;
  };
  lines: { label: string; amount: number }[];
  totalCharges: number;
  deposit: { collected: number; refunded?: number; refundedAt?: string; retained?: number };
  payments: { mode: "CASH" | "ONLINE"; method?: string; amount: number; receivedAt: string; reference?: string }[];
  amountReceived: number;
  balanceDue: number;
  owedToCustomer: number;
}

export interface BookingSummary {
  owedToCustomer?: number;
  damageTotal?: number;
  challanTotal?: number;
  depositRefunded?: number;
  depositRetained?: number;
  maxRefund?: number;
  suggestedRefund?: number;
  durationHours: number;
  durationDays: number;
  durationRemainderHours: number;
  dailyRate?: number;
  hourlyRate?: number;
  kmPerDay: number;
  extraKmRate: number;
  includedKm: number;
  amountReceived: number;
  cashReceived: number;
  onlineReceived: number;
  balanceDue: number;
}
export type PaymentMethod = "RAZORPAY" | "COD" | "UPI_QR" | "OFFLINE_CASH" | "OFFLINE_UPI" | "OFFLINE_OTHER";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  RAZORPAY: "Online (Razorpay)",
  COD: "Cash on Delivery",
  UPI_QR: "UPI QR",
  OFFLINE_CASH: "Cash (offline)",
  OFFLINE_UPI: "UPI (offline)",
  OFFLINE_OTHER: "Other (offline)",
};

export interface Booking {
  invoice?: { number: string; issuedAt: string };
  damages?: BookingDamage[];
  challans?: BookingChallan[];
  depositRefund?: DepositRefund;
  kmAdjustment?: KmAdjustment;
  _id: string;
  bookingId: string;
  user?: string;
  car: CarDetail | Car | string;
  customerName: string;
  mobile: string;
  email?: string;
  address?: string;
  pickupLocation: Location | string;
  dropLocation: Location | string;
  pickupDate: string;
  pickupTime: string;
  dropDate: string;
  dropTime: string;
  durationHours: number;
  baseAmount: number;
  additionalCharges: number;
  taxAmount: number;
  discountAmount: number;
  adminDiscount?: { type: "AMOUNT" | "PERCENTAGE"; value: number; amount: number };
  totalAmount: number;
  /** Refundable deposit, already included in totalAmount. */
  securityDeposit?: number;
  homeDelivery?: { requested: boolean; fee: number; address?: string };
  extensionCharges?: number;
  extensions?: BookingExtension[];
  payment: {
    status: PaymentStatus;
    method?: PaymentMethod;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    amount?: number;
    paidAt?: string;
    failureReason?: string;
    /** UPI QR screenshot. `url` is only sent to the owner and admins. */
    proof?: { url?: string; uploadedAt: string };
    amountReceived?: number;
    collections?: PaymentCollection[];
    reviewNote?: string;
    reviewedAt?: string;
  };
  kmPolicy?: { kmPerDay: number; extraKmRate: number };
  closure?: BookingClosure;
  /** Trip route entered by admin (printed as Source / Destination). */
  tripFrom?: string;
  tripTo?: string;
  /** ID numbers entered by admin for this booking (override the customer's). */
  documentNumbers?: DocumentNumbers;
  status: BookingStatus;
  source: "ONLINE" | "ADMIN_OFFLINE";
  specialRequest?: string;
  adminNotes?: string;
  createdAt: string;
}

export interface BookingExtension {
  _id: string;
  previousDropAt: string;
  newDropAt: string;
  extraHours: number;
  amount: number;
  paymentStatus: "PAID" | "PENDING";
  paymentMethod?: string;
  note?: string;
  createdAt: string;
}

export interface BookingStatusHistoryEntry {
  _id: string;
  status: BookingStatus;
  note?: string;
  createdAt: string;
}

export interface RazorpayOrderInfo {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
}

/* ---------------------------------------------------------------------- */
/* Customer dashboard, profile & KYC verification                         */
/* (appended by the auth/dashboard workstream — see src/app/login and     */
/* src/app/dashboard/**)                                                  */
/* ---------------------------------------------------------------------- */

export type VerificationStatus = "NOT_SUBMITTED" | "PENDING" | "VERIFIED" | "REJECTED";

export interface KycDocument {
  type: string;
  url: string;
  publicId: string;
}

export interface Verification {
  status: VerificationStatus;
  documents: KycDocument[];
  rejectionReason?: string;
  submittedAt?: string;
  reviewedAt?: string;
}

/** Full user profile document as returned by GET /auth/me and PUT /user/profile. */
export interface UserProfile {
  _id: string;
  name: string;
  mobile: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  profileImage?: { url: string };
  documentNumbers?: DocumentNumbers;
  verification: Verification;
  isBlocked: boolean;
  isVerifiedMobile: boolean;
  createdAt: string;
}

/** Lightweight car shape the backend populates onto a user's own bookings. */
export interface BookingCarSummary {
  name: string;
  brand: string;
  slug: string;
  mainImage?: { url: string; publicId: string };
  pricePerDay?: number;
}

/** A booking as returned by the authenticated /user/* endpoints (car populated with a summary shape, not the full CarDetail/Car). */
export interface UserBooking extends Omit<Booking, "car"> {
  car: BookingCarSummary;
}

export interface DashboardSummary {
  totalBookings: number;
  upcomingBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  pendingPaymentBookings: number;
  nextBooking: UserBooking | null;
}

/* ------------------------------------------------------------------ */
/* Admin-only types (appended for the admin panel)                     */
/* ------------------------------------------------------------------ */

export const ADMIN_PERMISSION_MODULES = [
  "dashboard",
  "cars",
  "bookings",
  "customers",
  "coupons",
  "offers",
  "blogs",
  "locations",
  "faqs",
  "testimonials",
  "contact",
  "cms",
  "settings",
  "users",
  "activityLogs",
  "seo",
] as const;
export type AdminPermissionModule = (typeof ADMIN_PERMISSION_MODULES)[number];

export const ADMIN_ROLES = ["SUPER_ADMIN", "ADMIN", "MANAGER", "CONTENT_MANAGER", "BOOKING_MANAGER", "SEO_MANAGER"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: AdminRole;
  permissions: string[];
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface ImageRef {
  url: string;
  publicId: string;
  /** Alt text for accessibility and image search. */
  alt?: string;
}

export interface CarSpecification {
  label: string;
  value: string;
}

export interface CarDocuments {
  rc?: ImageRef;
  insurance?: ImageRef;
  puc?: ImageRef;
}

/** Page-level indexing controls shared by blogs, cars and static pages. */
export interface PageIndexing {
  canonicalUrl?: string;
  noindex?: boolean;
  nofollow?: boolean;
  includeInSitemap?: boolean;
  /** Extra JSON-LD entered by an admin (validated JSON). */
  customSchema?: string;
}

export interface CarSeo extends PageIndexing {
  seoTitle?: string;
  metaDescription?: string;
  ogImage?: ImageRef;
}

export interface PageSeo extends PageIndexing {
  path: string;
  label?: string;
  metaTitle?: string;
  metaDescription?: string;
  ogImage?: ImageRef;
  updatedAt?: string;
}

export interface SeoRedirect {
  _id: string;
  from: string;
  to: string;
  statusCode: 301 | 302;
  isActive: boolean;
  note?: string;
  updatedAt?: string;
}

/**
 * Raw admin API shape for a Location doc — Mongoose's default JSON
 * serialization only emits `_id`, not the public site's `id` virtual, so
 * admin code must use this instead of the shared `Location` type.
 */
export interface AdminLocationDoc {
  _id: string;
  city: string;
  region: string;
  slug: string;
  address?: string;
  image?: ImageRef;
  isActive: boolean;
  showAllCars?: boolean;
}

export interface AdminCarDoc {
  _id: string;
  name: string;
  brand: string;
  model: string;
  slug: string;
  category: CarCategory;
  transmission: Transmission;
  fuel: FuelType;
  seats: number;
  tag?: string;
  pricePerDay: number;
  pricePerHour?: number;
  weeklyPrice?: number;
  monthlyPrice?: number;
  securityDeposit?: number;
  /** ₹ per km beyond the included km allowance. */
  extraKmRate?: number;
  registrationNumber?: string;
  homeDelivery?: HomeDelivery;
  description?: string;
  features: string[];
  specifications: CarSpecification[];
  location: AdminLocationDoc | string;
  allCities?: boolean;
  cities?: (AdminLocationDoc | string)[];
  mainImage: ImageRef;
  gallery: ImageRef[];
  documents?: CarDocuments;
  status: "AVAILABLE" | "BOOKED" | "MAINTENANCE" | "INACTIVE";
  isFeatured: boolean;
  seo?: CarSeo;
  bookingsCount?: number;
  createdAt?: string;
}

export interface AdminBookingListItem extends Omit<Booking, "car" | "pickupLocation" | "dropLocation"> {
  car: { _id: string; name: string; brand: string; model?: string; slug?: string } | string;
  pickupLocation: { _id: string; city: string; region: string } | string;
  dropLocation: { _id: string; city: string; region: string } | string;
}

export interface AdminBookingDetail extends Omit<Booking, "car" | "pickupLocation" | "dropLocation" | "user"> {
  car: AdminCarDoc;
  pickupLocation: AdminLocationDoc;
  dropLocation: AdminLocationDoc;
  user?: { _id: string; name: string; email?: string; mobile: string };
  coupon?: { code: string };
}

/** Customer profile + KYC documents attached to the admin booking view. */
export interface BookingCustomer {
  matchedBy: "account" | "mobile";
  _id: string;
  name: string;
  email?: string;
  mobile: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  profileImage?: { url: string };
  verificationStatus?: VerificationStatus;
  documentNumbers?: DocumentNumbers;
  documents: { type: string; url: string; isPdf: boolean }[];
}

export interface BookingHistoryEntry {
  _id: string;
  status: BookingStatus;
  note?: string;
  changedByAdmin?: { name: string };
  createdAt: string;
}

export interface VerificationDocument {
  type: string;
  url: string;
  publicId: string;
}

export interface AdminCustomer {
  _id: string;
  name: string;
  mobile: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  profileImage?: ImageRef;
  isBlocked: boolean;
  isVerifiedMobile: boolean;
  verification: {
    status: VerificationStatus;
    documents: VerificationDocument[];
    rejectionReason?: string;
    submittedAt?: string;
    reviewedAt?: string;
  };
  bookingsCount?: number;
  createdAt: string;
}

export interface Coupon {
  _id: string;
  code: string;
  description?: string;
  discountType: "PERCENTAGE" | "FIXED";
  percentage?: number;
  fixedAmount?: number;
  minBookingAmount?: number;
  maxDiscount?: number;
  applicableCars: (AdminCarDoc | string)[];
  usageLimit?: number;
  perUserLimit?: number;
  usedCount: number;
  startDate: string;
  expiryDate: string;
  isActive: boolean;
}

export interface AdminOffer {
  _id: string;
  eyebrow: string;
  title: string;
  description: string;
  terms?: string;
  code?: string;
  image: ImageRef;
  ctaLabel: string;
  ctaHref: string;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
}

export interface BlogCategory {
  _id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

export interface AdminBlog extends PageIndexing {
  _id: string;
  title: string;
  slug: string;
  excerpt?: string;
  content?: string;
  category?: BlogCategory | string;
  image: ImageRef;
  author?: string;
  status: "DRAFT" | "PUBLISHED";
  seoTitle?: string;
  metaDescription?: string;
  keywords?: string[];
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: ImageRef;
  readTime?: string;
  publishedAt?: string;
  createdAt: string;
}

export interface AdminFaq {
  _id: string;
  question: string;
  answer: string;
  order: number;
  isPublished: boolean;
}

export interface AdminTestimonial {
  _id: string;
  name: string;
  location?: string;
  rating: number;
  quote: string;
  car?: string;
  isFeatured: boolean;
  isPublished: boolean;
}

export interface AdminJourney {
  _id: string;
  slug: string;
  from: string;
  to: string;
  distanceKm: number;
  driveTime: string;
  highlight: string;
  image: ImageRef;
  isActive: boolean;
}

export type CarLeadStatus = "NEW" | "CONTACTED" | "ONBOARDED" | "REJECTED";

export interface CarLead {
  _id: string;
  name: string;
  mobile: string;
  carMakeModel: string;
  registrationNumber: string;
  manufacturingYear: number;
  city: string;
  details?: string;
  status: CarLeadStatus;
  createdAt: string;
}

export interface ContactEnquiry {
  _id: string;
  name: string;
  mobile: string;
  email?: string;
  message: string;
  status: "NEW" | "CONTACTED" | "RESOLVED";
  createdAt: string;
}

export interface CmsSettings {
  companyName: string;
  logo?: ImageRef;
  whatsappNumber: string;
  phone?: string;
  email?: string;
  address?: string;
  socialLinks: {
    instagram?: string;
    facebook?: string;
    youtube?: string;
    x?: string;
  };
  booking: {
    minRentalHours: number;
    maxRentalDays: number;
    /** Km included per completed 24 hours (default 300). */
    kmPerDay?: number;
    /** Default ₹/km beyond the allowance for cars without their own rate. */
    extraKmRate?: number;
    taxPercent: number;
    cancellationRulesText?: string;
  };
  seo: {
    defaultSeoTitle?: string;
    defaultDescription?: string;
    defaultOgImage?: ImageRef;
  };
}

export type SiteContentKey =
  | "about-us"
  | "contact-us"
  | "terms-and-conditions"
  | "cancellation-policy"
  | "refund-policy"
  | "privacy-policy";

export interface SiteContentPage {
  _id: string;
  key: SiteContentKey;
  title: string;
  content: string;
  updatedAt: string;
}

export interface ActivityLog {
  _id: string;
  admin: { name: string; email: string; role: string };
  action: string;
  module: string;
  recordId?: string;
  createdAt: string;
}

export interface DashboardStats {
  totalCars: number;
  availableCars: number;
  totalBookings: number;
  confirmedBookings: number;
  pendingPaymentBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalUsers: number;
  totalRevenue: number;
  recentBookings: AdminBookingListItem[];
  recentUsers: { name: string; mobile: string; createdAt: string }[];
  dailyRevenue: { date: string; total: number; count: number }[];
}

export type LandingPageType = "location" | "service";
export type LandingCarsMode = "none" | "location" | "selected";

export interface LandingFaq {
  question: string;
  answer: string;
}

/** Admin shape of a landing page (ids for relations). */
export interface AdminLandingPage extends PageIndexing {
  _id: string;
  title: string;
  slug: string;
  pageType: LandingPageType;
  h1: string;
  intro?: string;
  heroImage?: ImageRef | null;
  content: string;
  faqs: LandingFaq[];
  location?: string | null;
  carsMode: LandingCarsMode;
  carsHeading?: string;
  cars: string[];
  status: "DRAFT" | "PUBLISHED";
  publishedAt?: string;
  showInFooter: boolean;
  metaTitle?: string;
  metaDescription?: string;
  ogImage?: ImageRef | null;
  updatedAt?: string;
}

/** Public shape: relations resolved for rendering. */
export interface PublicLandingPage extends Omit<AdminLandingPage, "location" | "cars"> {
  location: { city: string; region: string; slug: string } | null;
  cars: Car[];
}

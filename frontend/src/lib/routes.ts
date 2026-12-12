/**
 * Single source of truth for paths. Nav menus, guards and redirects derive
 * from here — a page can't silently fall out of sync with its protection.
 */
export const ROUTES = {
  // public
  home: "/",
  lost: "/lost",
  found: "/found",
  search: "/search",
  item: (id: string) => `/items/${id}`,

  // guest-only
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  // Reached from an emailed link, so these must work whether or not the visitor
  // happens to be signed in — they live OUTSIDE the guest-guarded (auth) group.
  resetPassword: "/reset-password",
  verifyEmail: "/verify-email",

  // authenticated
  dashboard: "/dashboard",
  myItems: "/my-items",
  report: "/report",
  reportLost: "/report/lost",   // redirects → /report?type=lost
  reportFound: "/report/found", // redirects → /report?type=found
  notifications: "/notifications",
  profile: "/profile",
  /** Pricing + purchase history. */
  billing: "/billing",
  /**
   * Where the payment gateway returns the customer. Authenticated: the page
   * reads the payment's real status from the API, and that read needs a session
   * — the URL alone is not evidence anyone paid.
   */
  billingReturn: "/billing/return",

  // future (feature-flagged)
  matches: (itemId: string) => `/matches/${itemId}`,

  // administrators only — guarded by <AdminGuard>, enforced by the API
  admin: "/admin",
  adminUsers: "/admin/users",
  adminUser: (id: string) => `/admin/users/${id}`,
  adminItems: "/admin/items",
  adminItem: (id: string) => `/admin/items/${id}`,
  adminMatches: "/admin/matches",
  adminPayments: "/admin/payments",
  adminActivity: "/admin/activity",
  adminHotels: "/admin/hotels",
  adminHotel: (id: string) => `/admin/hotels/${id}`,
  // Sabtou Hotels — public
  hotels: "/hotels",
  hotel: (slug: string) => `/hotels/${slug}`,
  hotelReport: (slug: string) => `/hotels/${slug}/report`,
  hotelPoster: (slug: string) => `/poster/${slug}`,
  // Sabtou Hotels — staff (guarded by <HotelMemberGuard>, enforced by the API)
  staffHome: "/hotel",
  hotelJoin: "/hotel/join",
  staff: (hotelId: string) => `/hotel/${hotelId}`,
  staffRegister: (hotelId: string) => `/hotel/${hotelId}/register`,
  staffNewItem: (hotelId: string) => `/hotel/${hotelId}/register/new`,
  staffItem: (hotelId: string, itemId: string) => `/hotel/${hotelId}/register/${itemId}`,
  staffTeam: (hotelId: string) => `/hotel/${hotelId}/team`,
  staffSettings: (hotelId: string) => `/hotel/${hotelId}/settings`,
  staffRequests: (hotelId: string) => `/hotel/${hotelId}/requests`,
  staffRequest: (hotelId: string, requestId: string) => `/hotel/${hotelId}/requests/${requestId}`,
  staffReturns: (hotelId: string) => `/hotel/${hotelId}/returns`,
  staffEarnings: (hotelId: string) => `/hotel/${hotelId}/earnings`,
  // Sabtou Hotels — a guest's private page (the token travels in the #fragment)
  guestRequest: "/request",
  adminHotelReturns: "/admin/hotel-returns",
} as const;

/** Where to send an authenticated user by default. */
export const DEFAULT_AUTHED_ROUTE = ROUTES.dashboard;

/** Build the login redirect preserving the intended destination. */
export function loginWithNext(next: string): string {
  return `${ROUTES.login}?next=${encodeURIComponent(next)}`;
}

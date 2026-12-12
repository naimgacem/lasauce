/**
 * Domain API contracts. Real clients (HTTP) and mock adapters (in-memory)
 * implement the SAME interfaces — `services/index.ts` picks one per env, and
 * nothing above this layer ever knows which.
 */
import type {
  AdminAction,
  AdminActionQuery,
  AdminHotel,
  AdminHotelDetail,
  AdminHotelQuery,
  AdminItem,
  AdminItemDetail,
  AdminItemQuery,
  AdminMatch,
  AdminMatchQuery,
  AdminPayment,
  AdminPaymentDetail,
  AdminPaymentQuery,
  AdminStats,
  AdminUser,
  AdminUserDetail,
  AdminUserPatch,
  AdminUserQuery,
  CreditGrantPayload,
  ItemClosePayload,
} from "@/types/admin";
import type { Paginated } from "@/types/api";
import type {
  CourierChoicePayload,
  CourierRates,
  DeclineReason,
  DisposePayload,
  FoundItem,
  FoundItemPatch,
  FoundItemPayload,
  FoundItemQuery,
  GuestRequest,
  Hotel,
  HotelApplyPayload,
  HotelEarnings,
  HotelListQuery,
  HotelMember,
  HotelOverview,
  HotelPublic,
  HotelReturn,
  HotelUpdatePayload,
  Membership,
  PickupCodeIssued,
  RequestCreated,
  RequestPayload,
  RequestStatus,
  StaffRequest,
  StaffRequestList,
  StaffReturnSummary,
} from "@/types/hotel";
import type {
  AuthResponse,
  LoginPayload,
  ProfilePatch,
  RegisterPayload,
  User,
} from "@/types/auth";
import type {
  Checkout,
  CreditPack,
  Entitlements,
  Payment,
  UnlockResult,
} from "@/types/billing";
import type { Category } from "@/types/category";
import type { Claim, CreateClaimPayload } from "@/types/claim";
import type {
  CreateItemPayload,
  Item,
  ItemImage,
  ItemQuery,
  UpdateItemPayload,
} from "@/types/item";
import type {
  MatchFeedbackPayload,
  MatchSuggestion,
  MatchSuggestions,
} from "@/types/match";
import type { AppNotification, NotificationQuery } from "@/types/notification";

export interface AuthApi {
  register(payload: RegisterPayload): Promise<AuthResponse>;
  login(payload: LoginPayload): Promise<AuthResponse>;
  logout(refreshToken: string): Promise<void>;
  me(): Promise<User>;
  updateMe(patch: ProfilePatch): Promise<User>;
  forgotPassword(email: string): Promise<void>;
  resetPassword(token: string, newPassword: string): Promise<void>;
  /** Returns the freshly-verified user (backend: response_model=UserRead). */
  verifyEmail(token: string): Promise<User>;
}

export interface ItemsApi {
  list(query: ItemQuery): Promise<Paginated<Item>>;
  get(id: string): Promise<Item>;
  create(payload: CreateItemPayload): Promise<Item>;
  update(id: string, payload: UpdateItemPayload): Promise<Item>;
  /** Soft-close as withdrawn (the platform never hard-deletes user reports). */
  withdraw(id: string): Promise<void>;
  /** Close as recovered. */
  resolve(id: string): Promise<Item>;
  /** Upload photos. Server validates, strips EXIF and re-encodes to WebP. */
  uploadImages(id: string, files: File[]): Promise<ItemImage[]>;
  deleteImage(id: string, imageId: string): Promise<void>;
}

export interface CategoriesApi {
  tree(): Promise<Category[]>;
}

export interface NotificationsApi {
  list(query?: NotificationQuery): Promise<Paginated<AppNotification>>;
  unreadCount(): Promise<{ count: number }>;
  markRead(id: string): Promise<void>;
  markAllRead(): Promise<void>;
}

export interface MatchesApi {
  forItem(itemId: string): Promise<MatchSuggestions>;
  get(id: string): Promise<MatchSuggestion>;
  /**
   * Spend a credit (or the free allowance) to reveal one suggestion.
   * Idempotent — unlocking an already-open match charges nothing.
   * Throws a 402 `ApiError` when the balance is short; that is the signal to
   * open the paywall, and the only one that should.
   */
  unlock(id: string): Promise<UnlockResult>;
  confirm(id: string): Promise<MatchSuggestion>;
  reject(id: string): Promise<MatchSuggestion>;
  feedback(id: string, payload: MatchFeedbackPayload): Promise<void>;
  /** Re-embed and re-match. Returns once queued, not once finished. Free. */
  rematch(itemId: string): Promise<void>;
}

export interface BillingApi {
  /** The price ladder. Static per deploy. */
  packs(): Promise<CreditPack[]>;
  entitlements(): Promise<Entitlements>;
  checkout(payload: { pack_id: string; locale: string }): Promise<Checkout>;
  payments(): Promise<Payment[]>;
  /**
   * One payment — polled by the return page. The authoritative status, as
   * opposed to whatever the gateway's redirect URL claims: that URL can be
   * retyped, shared, or reached with the Back button.
   */
  payment(id: string): Promise<Payment>;
  /** Dev-only: settle a `manual` payment. Refused when APP_ENV=production. */
  simulate(id: string): Promise<Payment>;
}

export interface ClaimsApi {
  /** Submit a claim on someone else's item, answering their questions. */
  submit(itemId: string, payload: CreateClaimPayload): Promise<Claim>;
  /** Claims on MY item — reporter only. */
  forItem(itemId: string): Promise<Claim[]>;
  /** Claims I have submitted. */
  mine(): Promise<Claim[]>;
  get(id: string): Promise<Claim>;
  /** Owner-only. Releases contact details to both parties. */
  approve(id: string): Promise<Claim>;
  reject(id: string): Promise<Claim>;
  /** Claimant-only. */
  withdraw(id: string): Promise<Claim>;
  /** Owner of the object: it is back with me. Closes the report as recovered. */
  confirmReturn(id: string): Promise<Claim>;
  /** Finder: the promised reward was received, or was not paid. */
  settleReward(id: string, received: boolean): Promise<Claim>;
}

/**
 * The admin console. Every call is refused (403) unless the session belongs to
 * an administrator, and every mutation is written to the audit log server-side.
 */
export interface AdminApi {
  stats(): Promise<AdminStats>;
  /** Re-queue every matchable report whose AI processing failed. */
  retryFailed(): Promise<{ requeued: number }>;

  users(query: AdminUserQuery): Promise<Paginated<AdminUser>>;
  user(id: string): Promise<AdminUserDetail>;
  updateUser(id: string, patch: AdminUserPatch): Promise<AdminUserDetail>;
  grantCredits(id: string, payload: CreditGrantPayload): Promise<AdminUserDetail>;

  items(query: AdminItemQuery): Promise<Paginated<AdminItem>>;
  item(id: string): Promise<AdminItemDetail>;
  closeItem(id: string, payload: ItemClosePayload): Promise<AdminItemDetail>;
  reopenItem(id: string, note?: string): Promise<AdminItemDetail>;
  reprocessItem(id: string): Promise<AdminItemDetail>;
  deleteImage(itemId: string, imageId: string, reason?: string): Promise<AdminItemDetail>;

  matches(query: AdminMatchQuery): Promise<Paginated<AdminMatch>>;
  retractMatch(id: string, note?: string): Promise<AdminMatch>;

  payments(query: AdminPaymentQuery): Promise<Paginated<AdminPayment>>;
  payment(id: string): Promise<AdminPaymentDetail>;

  actions(query: AdminActionQuery): Promise<Paginated<AdminAction>>;

  hotels(query: AdminHotelQuery): Promise<Paginated<AdminHotel>>;
  hotel(id: string): Promise<AdminHotelDetail>;
  verifyHotel(id: string, reason?: string): Promise<AdminHotelDetail>;
  suspendHotel(id: string, reason: string): Promise<AdminHotelDetail>;
  reinstateHotel(id: string, reason?: string): Promise<AdminHotelDetail>;
  hotelReturns(status?: string): Promise<StaffReturnSummary[]>;
  advanceReturn(returnId: string): Promise<HotelReturn>;
  hotelEarnings(hotelId: string): Promise<HotelEarnings>;
  recordPayout(hotelId: string, method: string, reference: string): Promise<HotelEarnings>;
}

/** Sabtou Hotels — what anyone may read: the directory and each hotel's page. */
export interface HotelsPublicApi {
  list(query: HotelListQuery): Promise<Paginated<HotelPublic>>;
  get(slug: string): Promise<HotelPublic>;
  createRequest(slug: string, payload: RequestPayload): Promise<RequestCreated>;
}

/** Sabtou Hotels — a guest's own request, reached with the token from their link. */
export interface GuestRequestApi {
  get(token: string): Promise<GuestRequest>;
  addPhotos(token: string, files: File[]): Promise<GuestRequest>;
  cancel(token: string): Promise<GuestRequest>;
  choosePickup(token: string, method: "reception" | "proxy", proxyName?: string): Promise<PickupCodeIssued>;
  rates(token: string, wilaya: number): Promise<CourierRates>;
  chooseCourier(token: string, payload: CourierChoicePayload): Promise<HotelReturn>;
  pay(token: string, method: "edahabia" | "cib"): Promise<HotelReturn>;
}

/**
 * Sabtou Hotels — the hotels the signed-in user belongs to. Every call is
 * scoped to one hotel by its id; the API refuses (404) a hotel you are not in.
 */
export interface HotelStaffApi {
  mine(): Promise<Membership[]>;
  apply(payload: HotelApplyPayload): Promise<Membership>;
  get(hotelId: string): Promise<Hotel>;
  update(hotelId: string, patch: HotelUpdatePayload): Promise<Hotel>;
  overview(hotelId: string): Promise<HotelOverview>;
  members(hotelId: string): Promise<HotelMember[]>;
  addMember(hotelId: string, email: string): Promise<HotelMember>;
  removeMember(hotelId: string, userId: string): Promise<void>;
  items(hotelId: string, query: FoundItemQuery): Promise<Paginated<FoundItem>>;
  item(hotelId: string, itemId: string): Promise<FoundItem>;
  createItem(hotelId: string, payload: FoundItemPayload): Promise<FoundItem>;
  updateItem(hotelId: string, itemId: string, patch: FoundItemPatch): Promise<FoundItem>;
  addImages(hotelId: string, itemId: string, files: File[]): Promise<FoundItem>;
  deleteImage(hotelId: string, itemId: string, imageId: string): Promise<FoundItem>;
  dispose(hotelId: string, itemId: string, payload: DisposePayload): Promise<FoundItem>;
  extendRetention(hotelId: string, itemId: string, until: string): Promise<FoundItem>;
  requests(hotelId: string, query: { status?: RequestStatus; page?: number }): Promise<StaffRequestList>;
  request(hotelId: string, requestId: string): Promise<StaffRequest>;
  approve(hotelId: string, requestId: string, itemId: string): Promise<StaffRequest>;
  wait(hotelId: string, requestId: string): Promise<StaffRequest>;
  decline(hotelId: string, requestId: string, reason: DeclineReason, note?: string): Promise<StaffRequest>;
  rematch(hotelId: string, requestId: string): Promise<StaffRequest>;
  dismiss(hotelId: string, requestId: string, candidateId: string): Promise<StaffRequest>;
  returns(hotelId: string, status?: string): Promise<StaffReturnSummary[]>;
  verifyPickup(
    hotelId: string,
    returnId: string,
    payload: { code: string; collected_by_name?: string | null; id_checked: boolean },
  ): Promise<HotelReturn>;
  handover(hotelId: string, returnId: string): Promise<HotelReturn>;
  earnings(hotelId: string): Promise<HotelEarnings>;
}

export interface Api {
  auth: AuthApi;
  items: ItemsApi;
  categories: CategoriesApi;
  notifications: NotificationsApi;
  matches: MatchesApi;
  claims: ClaimsApi;
  billing: BillingApi;
  admin: AdminApi;
  hotels: HotelsPublicApi;
  hotelStaff: HotelStaffApi;
  guestRequest: GuestRequestApi;
}

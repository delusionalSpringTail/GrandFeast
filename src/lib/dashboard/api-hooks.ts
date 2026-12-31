"use client";

/**
 * Real-API data layer for the dashboard (customer batch; designed for
 * manager/admin reuse in later commits).
 *
 * - `useApiResource` is the one loading/error/refetch hook every dashboard
 *   page uses; pass a stable `key` describing the request.
 * - Mappers translate Express shapes (see grandfeast-server modules) into
 *   the existing dashboard types in `./types`, so page UI stays unchanged.
 *   Booking snapshots carry package/menu/manager display data, so customer
 *   pages never need the catalog or user directory to render a booking.
 * - Mutation helpers are plain async functions; components own busy state
 *   and toasts, then call `refetch()` from their resource hook.
 */

import { useCallback, useEffect, useRef, useState } from "react";

import {
  apiFetch,
  type ApiBooking,
  type ApiCategory,
  type ApiManager,
  type ApiMenuItem,
  type ApiPackage,
  type ApiReview,
} from "@/lib/api-client";
import type {
  Booking,
  BookingStatus,
  Category,
  CateringPackage,
  DashboardUser,
  MenuItem,
  PaymentStatus,
  Transaction,
  TransactionStatus,
} from "./types";
import { normalizeRole } from "./types";

/* ------------------------------------------------------------------ */
/* Generic resource hook                                               */
/* ------------------------------------------------------------------ */

export interface ApiResource<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useApiResource<T>(
  key: string,
  fetcher: () => Promise<T>,
): ApiResource<T> {
  // Result is tagged with its request key: a key change reads as loading
  // (previous data stays visible) without setState-in-effect.
  const [state, setState] = useState<{
    key: string;
    data: T | null;
    error: string | null;
  }>({ key: "", data: null, error: null });
  const [refetching, setRefetching] = useState(false);
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const refetch = useCallback(async () => {
    setRefetching(true);
    try {
      const data = await fetcherRef.current();
      setState({ key, data, error: null });
    } catch (err) {
      setState((prev) => ({
        key,
        data: prev.data,
        error:
          err instanceof Error
            ? err.message
            : "Something went wrong. Please retry.",
      }));
    } finally {
      setRefetching(false);
    }
  }, [key]);

  useEffect(() => {
    let cancelled = false;
    fetcherRef
      .current()
      .then((data) => {
        if (!cancelled) setState({ key, data, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setState((prev) => ({
            key,
            data: prev.data,
            error:
              err instanceof Error
                ? err.message
                : "Something went wrong. Please retry.",
          }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  return {
    data: state.data,
    loading: state.key !== key || refetching,
    error: state.key === key ? state.error : null,
    refetch,
  };
}

/* ------------------------------------------------------------------ */
/* Raw API shapes not yet in api-client                                */
/* ------------------------------------------------------------------ */

/** Booking as serialized by bookings.service (snapshot included). */
export interface ApiBookingDetail extends ApiBooking {
  customerId?: string;
  /** Not sent by the server yet — mapped if/when it embeds the customer. */
  customer?: ApiManager | null;
  pricePerGuest?: number;
  flagged?: boolean;
  reportNote?: string | null;
  rejectionNote?: string | null;
  createdAt?: string;
  snapshot?: ApiBooking["snapshot"] & {
    categoryId?: string | null;
    categoryName?: string | null;
    imageUrl?: string | null;
    minGuests?: number;
    maxGuests?: number;
  };
}

/** Payment as serialized by payments.service. Status: Pending|Paid|Failed. */
export interface ApiPayment {
  id: string;
  transactionId: string;
  bookingId: string;
  bookingRef?: string;
  customerId: string;
  managerId: string;
  amount: number;
  currency?: string;
  status: string;
  method?: string;
  paidAt?: string;
  createdAt?: string;
}

/** GET /api/me — publicUser shape from auth.service. */
export interface ApiMe {
  id: string;
  name: string;
  email: string;
  phone?: string;
  image?: string;
  role: string;
  managerRequest: boolean;
  isBlocked: boolean;
  isActive?: boolean;
  joinedAt?: string;
  businessName?: string;
  businessDescription?: string;
  businessAddress?: string;
  businessPhone?: string;
  businessEmail?: string;
  coverImage?: string;
}

export interface CustomerAnalytics {
  totalBookings: number;
  pendingRequests: number;
  confirmedBookings: number;
  completedEvents: number;
  totalAmountPaid: number;
  successfulTransactions: number;
  awaitingPayment: { count: number; amount: number };
  bookingStatusDistribution: { status: string; count: number }[];
  monthlyTrend: { month: string; revenue: number; bookings: number }[];
  recentBookings: ApiBookingDetail[];
}

export interface ApiMyReview extends ApiReview {
  bookingId?: string;
  bookingRef?: string;
}

/* ------------------------------------------------------------------ */
/* Mappers: API shape -> dashboard type                                */
/* ------------------------------------------------------------------ */

const BOOKING_STATUSES: BookingStatus[] = [
  "Pending",
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
  "Cancelled",
  "Rejected",
];

export function mapMenuItems(items: ApiMenuItem[] | undefined): MenuItem[] {
  return (items ?? []).map((item, index) => ({
    id: `${item.name}-${index}`,
    name: item.name,
    category: item.category,
    description: item.description ?? "",
    dietaryTag: item.dietaryTag,
  }));
}

export function mapManager(manager: ApiManager | null | undefined): DashboardUser | undefined {
  if (!manager) return undefined;
  return {
    id: manager.id,
    name: manager.name,
    email: manager.email ?? "",
    phone: manager.phone,
    image: manager.image,
    role: "manager",
    managerRequest: false,
    isBlocked: false,
    joinedAt: "",
    businessName: manager.businessName,
    businessDescription: manager.businessDescription,
    businessAddress: manager.businessAddress,
    businessPhone: manager.businessPhone,
    businessEmail: manager.businessEmail,
    coverImage: manager.coverImage,
  };
}

export function mapMe(me: ApiMe): DashboardUser {
  return {
    id: me.id,
    name: me.name,
    email: me.email,
    phone: me.phone,
    image: me.image,
    role: normalizeRole(me.role),
    managerRequest: Boolean(me.managerRequest),
    isBlocked: Boolean(me.isBlocked),
    joinedAt: me.joinedAt ?? "",
    businessName: me.businessName,
    businessDescription: me.businessDescription,
    businessAddress: me.businessAddress,
    businessPhone: me.businessPhone,
    businessEmail: me.businessEmail,
    coverImage: me.coverImage,
  };
}

export function mapCategory(category: ApiCategory): Category {
  return {
    id: category.id,
    name: category.name,
    description: category.description ?? "",
    icon: category.icon ?? "UtensilsCrossed",
    imageUrl: category.imageUrl,
  };
}

/** Catalog package plus the manager/category the API embeds. */
export interface CatalogPackage extends CateringPackage {
  manager?: DashboardUser;
  categoryName?: string;
}

export function mapPackage(pkg: ApiPackage): CatalogPackage {
  return {
    id: pkg.id,
    managerId: pkg.managerId,
    categoryId: pkg.categoryId,
    name: pkg.name,
    description: pkg.description ?? "",
    pricePerGuest: pkg.pricePerGuest,
    minGuests: pkg.minGuests,
    maxGuests: pkg.maxGuests,
    visible: pkg.visible,
    imageUrl: pkg.imageUrl,
    menuItems: mapMenuItems(pkg.menuItems),
    dietaryTags: pkg.dietaryTags ?? [],
    manager: mapManager(pkg.manager),
    categoryName: pkg.category?.name,
  };
}

/** Booking plus snapshot display data (no catalog lookup needed). */
export interface CustomerBooking extends Booking {
  packageName: string;
  pricePerGuest?: number;
  categoryName?: string;
  imageUrl?: string;
  eventType?: string;
  menuItems: MenuItem[];
  manager?: DashboardUser;
}

export function mapBooking(booking: ApiBookingDetail): CustomerBooking {
  const snapshot = booking.snapshot;
  return {
    id: booking.id,
    ref: booking.ref ?? booking.id.slice(-8).toUpperCase(),
    customerId: booking.customerId ?? "",
    managerId: booking.managerId ?? snapshot?.manager?.id ?? "",
    packageId: booking.packageId,
    eventDate: booking.eventDate,
    eventTime: booking.eventTime ?? "",
    venue: booking.venue,
    guestCount: booking.guestCount,
    notes: booking.notes || undefined,
    status: BOOKING_STATUSES.includes(booking.status as BookingStatus)
      ? (booking.status as BookingStatus)
      : "Pending",
    totalAmount: booking.totalAmount,
    paymentStatus: (booking.paymentStatus as PaymentStatus) ?? "Awaiting Payment",
    flagged: booking.flagged,
    reportNote: booking.reportNote ?? undefined,
    rejectionNote: booking.rejectionNote ?? undefined,
    createdAt: booking.createdAt ?? booking.eventDate,
    packageName: snapshot?.packageName ?? "Catering package",
    pricePerGuest: snapshot?.pricePerGuest ?? booking.pricePerGuest,
    categoryName: snapshot?.categoryName ?? undefined,
    imageUrl: snapshot?.imageUrl ?? undefined,
    eventType: booking.eventType,
    menuItems: mapMenuItems(snapshot?.menuItems),
    manager: mapManager(snapshot?.manager),
  };
}

/** Server payment status "Paid" reads as "Successful" in dashboard UI. */
export function mapPayment(payment: ApiPayment): Transaction {
  const status: TransactionStatus =
    payment.status === "Paid"
      ? "Successful"
      : payment.status === "Failed"
        ? "Failed"
        : payment.status === "Refunded"
          ? "Refunded"
          : "Pending";
  return {
    id: payment.id,
    ref: payment.transactionId,
    bookingId: payment.bookingId,
    customerId: payment.customerId,
    managerId: payment.managerId,
    amount: payment.amount,
    status,
    method: payment.method ?? "Stripe",
    createdAt: payment.paidAt ?? payment.createdAt ?? "",
  };
}

/* ------------------------------------------------------------------ */
/* Fetchers + mutations (customer; manager/admin add theirs here)      */
/* ------------------------------------------------------------------ */

export async function fetchCustomerAnalytics(): Promise<CustomerAnalytics> {
  const res = await apiFetch<CustomerAnalytics>("/api/analytics/customer");
  return res.data;
}

export async function fetchMyBookings(): Promise<CustomerBooking[]> {
  const res = await apiFetch<ApiBookingDetail[]>("/api/bookings/me");
  return res.data.map(mapBooking);
}

export async function fetchBooking(id: string): Promise<CustomerBooking> {
  const res = await apiFetch<ApiBookingDetail>(`/api/bookings/${id}`);
  return mapBooking(res.data);
}

export async function fetchMyPayments(): Promise<Transaction[]> {
  const res = await apiFetch<ApiPayment[]>("/api/payments/me");
  return res.data.map(mapPayment);
}

export async function fetchMyReviews(): Promise<ApiMyReview[]> {
  const res = await apiFetch<ApiMyReview[]>("/api/reviews/me");
  return res.data;
}

export async function fetchMe(): Promise<DashboardUser> {
  const res = await apiFetch<ApiMe>("/api/me");
  return mapMe(res.data);
}

export async function fetchCategories(): Promise<Category[]> {
  const res = await apiFetch<ApiCategory[]>("/api/categories", { auth: false });
  return res.data.map(mapCategory);
}

export async function fetchCatalogPackages(query: {
  search?: string;
  category?: string;
}): Promise<CatalogPackage[]> {
  const res = await apiFetch<ApiPackage[]>("/api/packages", {
    auth: false,
    query: { search: query.search, category: query.category, limit: 50 },
  });
  return res.data.map(mapPackage);
}

export async function fetchPackageDetail(id: string): Promise<CatalogPackage> {
  const res = await apiFetch<ApiPackage>(`/api/packages/${id}`, { auth: false });
  return mapPackage(res.data);
}

export interface CreateBookingInput {
  packageId: string;
  eventDate: string;
  eventTime?: string;
  venue: string;
  eventType: string;
  guestCount: number;
  notes?: string;
}

/** Server computes the fixed total; never send an amount. */
export async function createBooking(input: CreateBookingInput): Promise<CustomerBooking> {
  const res = await apiFetch<ApiBookingDetail>("/api/bookings", {
    method: "POST",
    body: input,
  });
  return mapBooking(res.data);
}

export async function cancelBooking(id: string): Promise<CustomerBooking> {
  const res = await apiFetch<ApiBookingDetail>(`/api/bookings/${id}/cancel`, {
    method: "PATCH",
  });
  return mapBooking(res.data);
}

/** Returns the Stripe Checkout URL to redirect the browser to. */
export async function startCheckout(bookingId: string): Promise<string> {
  const res = await apiFetch<{ checkoutUrl: string; sessionId: string }>(
    "/api/payments/checkout",
    { method: "POST", body: { bookingId } },
  );
  return res.data.checkoutUrl;
}

export interface VerifyPaymentResult {
  paid: boolean;
  alreadyPaid?: boolean;
  status?: string;
  bookingId: string;
}

export async function verifyPayment(sessionId: string): Promise<VerifyPaymentResult> {
  const res = await apiFetch<VerifyPaymentResult>(
    `/api/payments/verify/${encodeURIComponent(sessionId)}`,
  );
  return res.data;
}

export async function submitReview(input: {
  bookingId: string;
  rating: number;
  comment: string;
}): Promise<ApiMyReview> {
  const res = await apiFetch<ApiMyReview>("/api/reviews", {
    method: "POST",
    body: input,
  });
  return res.data;
}

export async function updateMe(input: {
  name: string;
  phone?: string | null;
  image?: string | null;
}): Promise<DashboardUser> {
  const res = await apiFetch<ApiMe>("/api/me", { method: "PATCH", body: input });
  return mapMe(res.data);
}

export async function requestManagerAccess(): Promise<DashboardUser> {
  const res = await apiFetch<ApiMe>("/api/me/manager-request", { method: "POST" });
  return mapMe(res.data);
}

/* ------------------------------------------------------------------ */
/* Manager batch                                                       */
/* ------------------------------------------------------------------ */

export interface ManagerAnalytics {
  totalPackages: number;
  visiblePackages: number;
  /** Pending booking requests awaiting a decision. */
  bookingRequests: number;
  totalBookings: number;
  confirmedBookings: number;
  completedEvents: number;
  revenueReceived: number;
  successfulTransactions: number;
  awaitingPayment: { count: number; amount: number };
  bookingStatusDistribution: { status: string; count: number }[];
  popularPackages: {
    packageId: string;
    packageName?: string;
    bookings: number;
    revenueBooked: number;
  }[];
  monthlyTrend: { month: string; revenue: number; bookings: number }[];
}

/**
 * Manager-side booking: same snapshot display data as the customer view.
 * The server does not embed the customer yet, so `customer` is usually
 * undefined and the UI falls back to a generic customer cell.
 */
export interface ManagerBooking extends CustomerBooking {
  customer?: DashboardUser;
}

export function mapManagerBooking(booking: ApiBookingDetail): ManagerBooking {
  return {
    ...mapBooking(booking),
    customer: booking.customer
      ? { ...(mapManager(booking.customer) as DashboardUser), role: "user" }
      : undefined,
  };
}

/** Manager payment: dashboard transaction plus booking ref/currency. */
export interface ManagerTransaction extends Transaction {
  bookingRef?: string;
  currency?: string;
}

export function mapManagerPayment(payment: ApiPayment): ManagerTransaction {
  return {
    ...mapPayment(payment),
    bookingRef: payment.bookingRef,
    currency: payment.currency,
  };
}

export async function fetchManagerAnalytics(): Promise<ManagerAnalytics> {
  const res = await apiFetch<ManagerAnalytics>("/api/analytics/manager");
  return res.data;
}

export async function fetchManagerBookings(): Promise<ManagerBooking[]> {
  const res = await apiFetch<ApiBookingDetail[]>("/api/bookings/manager");
  return res.data.map(mapManagerBooking);
}

/** Confirmed -> Completed events only (server filters to the event flow). */
export async function fetchManagerEvents(): Promise<ManagerBooking[]> {
  const res = await apiFetch<ApiBookingDetail[]>("/api/events/manager");
  return res.data.map(mapManagerBooking);
}

export async function fetchManagerPayments(): Promise<ManagerTransaction[]> {
  const res = await apiFetch<ApiPayment[]>("/api/payments/manager");
  return res.data.map(mapManagerPayment);
}

export async function fetchManagerPayment(
  id: string,
): Promise<ManagerTransaction> {
  const res = await apiFetch<ApiPayment>(`/api/payments/manager/${id}`);
  return mapManagerPayment(res.data);
}

/** Own packages including hidden ones (soft-deleted excluded server-side). */
export async function fetchMyPackages(): Promise<CatalogPackage[]> {
  const res = await apiFetch<ApiPackage[]>("/api/packages/mine");
  return res.data.map(mapPackage);
}

export async function fetchManagerProfile(): Promise<DashboardUser> {
  const res = await apiFetch<ApiMe>("/api/manager/profile");
  return mapMe(res.data);
}

export interface PackageInput {
  name: string;
  description: string;
  categoryId: string;
  pricePerGuest: number;
  minGuests: number;
  maxGuests: number;
  visible: boolean;
  imageUrl?: string | null;
  dietaryTags: string[];
  menuItems: {
    name: string;
    category: MenuItem["category"];
    description: string;
    dietaryTag?: string;
  }[];
}

export async function createPackage(
  input: PackageInput,
): Promise<CatalogPackage> {
  const res = await apiFetch<ApiPackage>("/api/packages", {
    method: "POST",
    body: input,
  });
  return mapPackage(res.data);
}

export async function updatePackage(
  id: string,
  patch: Partial<PackageInput>,
): Promise<CatalogPackage> {
  const res = await apiFetch<ApiPackage>(`/api/packages/${id}`, {
    method: "PATCH",
    body: patch,
  });
  return mapPackage(res.data);
}

export interface DeletePackageResult {
  id: string;
  /** True when bookings reference it: archived + hidden, history kept. */
  softDeleted: boolean;
  bookingCount: number;
}

export async function deletePackage(
  id: string,
): Promise<DeletePackageResult> {
  const res = await apiFetch<DeletePackageResult>(`/api/packages/${id}`, {
    method: "DELETE",
  });
  return res.data;
}

/** Accept/reject a Pending request. Fixed price: no amount is ever sent. */
export async function decideBooking(
  id: string,
  status: "Confirmed" | "Rejected",
  rejectionNote?: string,
): Promise<ManagerBooking> {
  const res = await apiFetch<ApiBookingDetail>(`/api/bookings/${id}/decision`, {
    method: "PATCH",
    body: { status, rejectionNote: rejectionNote ?? "" },
  });
  return mapManagerBooking(res.data);
}

/** Forward-only, one step: Confirmed -> Preparation -> In Progress -> Completed. */
export async function advanceEventStatus(
  id: string,
  status: BookingStatus,
): Promise<ManagerBooking> {
  const res = await apiFetch<ApiBookingDetail>(`/api/events/${id}/status`, {
    method: "PATCH",
    body: { status },
  });
  return mapManagerBooking(res.data);
}

export interface ManagerProfileInput {
  businessName?: string;
  businessDescription?: string | null;
  businessPhone?: string | null;
  businessEmail?: string | null;
  businessAddress?: string | null;
  coverImage?: string | null;
  name?: string;
  phone?: string | null;
  image?: string | null;
}

export async function updateManagerProfile(
  input: ManagerProfileInput,
): Promise<DashboardUser> {
  const res = await apiFetch<ApiMe>("/api/manager/profile", {
    method: "PATCH",
    body: input,
  });
  return mapMe(res.data);
}

/* ------------------------------------------------------------------ */
/* Admin batch                                                         */
/* ------------------------------------------------------------------ */

export interface AdminAnalytics {
  totalCustomers: number;
  totalManagers: number;
  totalAdmins: number;
  pendingManagerRequests: number;
  totalPackages: number;
  visiblePackages: number;
  hiddenPackages: number;
  totalBookings: number;
  completedEvents: number;
  pendingRequests: number;
  confirmedBookings: number;
  flaggedBookings: number;
  revenueReceived: number;
  successfulTransactions: number;
  awaitingPayment: { count: number; amount: number };
  bookingStatusDistribution: { status: string; count: number }[];
  bookingsPerManager: {
    managerId: string;
    bookings: number;
    completedEvents: number;
    managerName?: string;
    managerEmail?: string;
  }[];
  popularPackages: {
    packageId: string;
    packageName?: string;
    bookings: number;
    revenueBooked: number;
  }[];
  monthlyTrend: { month: string; revenue: number; bookings: number }[];
}

/** publicUser plus admin list counts (package/booking tallies). */
export interface AdminUser extends DashboardUser {
  /** Managers: false = deactivated (enforced server-side in requireAuth). */
  isActive: boolean;
  packageCount?: number;
  bookingCount?: number;
}

interface ApiAdminUser extends ApiMe {
  packageCount?: number;
  bookingCount?: number;
}

export function mapAdminUser(user: ApiAdminUser): AdminUser {
  return {
    ...mapMe(user),
    isActive: user.isActive !== false,
    packageCount: user.packageCount,
    bookingCount: user.bookingCount,
  };
}

/** Admin booking: snapshot display data; customer is not embedded. */
export type AdminBooking = ManagerBooking;

/** Admin transaction: dashboard transaction plus booking ref/currency. */
export type AdminTransaction = ManagerTransaction;

export interface AdminCategory extends Category {
  packageCount: number;
}

export async function fetchAdminAnalytics(): Promise<AdminAnalytics> {
  const res = await apiFetch<AdminAnalytics>("/api/analytics/admin");
  return res.data;
}

/* ---- Managers ---- */

export async function fetchAdminManagers(
  search?: string,
): Promise<AdminUser[]> {
  const res = await apiFetch<ApiAdminUser[]>("/api/admin/managers", {
    query: { search: search?.trim() || undefined },
  });
  return res.data.map(mapAdminUser);
}

export async function fetchManagerRequests(): Promise<AdminUser[]> {
  const res = await apiFetch<ApiAdminUser[]>("/api/admin/manager-requests");
  return res.data.map(mapAdminUser);
}

/** Promote an existing account to manager by email (also approves a request). */
export async function authorizeManager(email: string): Promise<AdminUser> {
  const res = await apiFetch<ApiAdminUser>("/api/admin/managers/authorize", {
    method: "POST",
    body: { email: email.trim() },
  });
  return mapAdminUser(res.data);
}

export async function declineManagerRequest(id: string): Promise<AdminUser> {
  const res = await apiFetch<ApiAdminUser>(
    `/api/admin/manager-requests/${id}/decline`,
    { method: "PATCH" },
  );
  return mapAdminUser(res.data);
}

export async function setManagerActive(
  id: string,
  isActive: boolean,
): Promise<AdminUser> {
  const res = await apiFetch<ApiAdminUser>(`/api/admin/managers/${id}/active`, {
    method: "PATCH",
    body: { isActive },
  });
  return mapAdminUser(res.data);
}

export interface ManagerDetail {
  manager: AdminUser;
  packages: CatalogPackage[];
  bookings: AdminBooking[];
}

export async function fetchManagerDetail(id: string): Promise<ManagerDetail> {
  const res = await apiFetch<{
    manager: ApiAdminUser;
    packages: ApiPackage[];
    bookings: ApiBookingDetail[];
  }>(`/api/admin/managers/${id}`);
  return {
    manager: mapAdminUser(res.data.manager),
    packages: res.data.packages.map(mapPackage),
    bookings: res.data.bookings.map(mapManagerBooking),
  };
}

/* ---- Customers / users ---- */

export interface AdminCustomersPage {
  users: AdminUser[];
  total: number;
}

export async function fetchAdminCustomers(query: {
  search?: string;
  role?: string;
}): Promise<AdminCustomersPage> {
  const res = await apiFetch<ApiAdminUser[]>("/api/admin/customers", {
    query: {
      search: query.search?.trim() || undefined,
      role: query.role || undefined,
      limit: 100,
    },
  });
  return {
    users: res.data.map(mapAdminUser),
    total: res.meta?.total ?? res.data.length,
  };
}

export interface CustomerDetail {
  customer: AdminUser;
  bookings: AdminBooking[];
}

export async function fetchCustomerDetail(id: string): Promise<CustomerDetail> {
  const res = await apiFetch<{
    customer: ApiAdminUser;
    bookings: ApiBookingDetail[];
  }>(`/api/admin/customers/${id}`);
  return {
    customer: mapAdminUser(res.data.customer),
    bookings: res.data.bookings.map(mapManagerBooking),
  };
}

export async function setUserRole(
  id: string,
  role: DashboardUser["role"],
): Promise<AdminUser> {
  const res = await apiFetch<ApiAdminUser>(`/api/admin/customers/${id}/role`, {
    method: "PATCH",
    body: { role },
  });
  return mapAdminUser(res.data);
}

export async function setUserBlocked(
  id: string,
  isBlocked: boolean,
): Promise<AdminUser> {
  const res = await apiFetch<ApiAdminUser>(`/api/admin/customers/${id}/block`, {
    method: "PATCH",
    body: { isBlocked },
  });
  return mapAdminUser(res.data);
}

/* ---- Packages (all, incl. hidden; no manager/category embed) ---- */

export interface AdminPackagesPage {
  packages: CatalogPackage[];
  total: number;
}

export async function fetchAdminPackages(query: {
  search?: string;
  category?: string;
  manager?: string;
  visibility?: string;
}): Promise<AdminPackagesPage> {
  const res = await apiFetch<ApiPackage[]>("/api/admin/packages", {
    query: {
      search: query.search?.trim() || undefined,
      category: query.category || undefined,
      manager: query.manager || undefined,
      visibility: query.visibility || undefined,
      limit: 100,
    },
  });
  return {
    packages: res.data.map(mapPackage),
    total: res.meta?.total ?? res.data.length,
  };
}

/** Admin listing edit. Manager reassignment is not supported by the API. */
export type AdminPackagePatch = Partial<
  Pick<
    PackageInput,
    | "name"
    | "description"
    | "categoryId"
    | "pricePerGuest"
    | "minGuests"
    | "maxGuests"
    | "visible"
    | "imageUrl"
    | "dietaryTags"
  >
>;

export async function adminEditPackage(
  id: string,
  patch: AdminPackagePatch,
): Promise<CatalogPackage> {
  const res = await apiFetch<ApiPackage>(`/api/admin/packages/${id}`, {
    method: "PATCH",
    body: patch,
  });
  return mapPackage(res.data);
}

export async function setPackageVisibility(
  id: string,
  visible: boolean,
): Promise<CatalogPackage> {
  const res = await apiFetch<ApiPackage>(
    `/api/admin/packages/${id}/visibility`,
    { method: "PATCH", body: { visible } },
  );
  return mapPackage(res.data);
}

export async function adminRemovePackage(
  id: string,
): Promise<DeletePackageResult> {
  const res = await apiFetch<DeletePackageResult>(`/api/admin/packages/${id}`, {
    method: "DELETE",
  });
  return res.data;
}

/* ---- Categories ---- */

export async function fetchAdminCategories(): Promise<AdminCategory[]> {
  const res = await apiFetch<ApiCategory[]>("/api/categories", {
    auth: false,
  });
  return res.data.map((category) => ({
    ...mapCategory(category),
    packageCount: category.packageCount ?? 0,
  }));
}

export interface CategoryInput {
  name: string;
  description: string;
  icon: string;
  imageUrl?: string | null;
}

export async function createCategory(
  input: CategoryInput,
): Promise<AdminCategory> {
  const res = await apiFetch<ApiCategory>("/api/categories", {
    method: "POST",
    body: input,
  });
  return { ...mapCategory(res.data), packageCount: 0 };
}

export async function updateCategory(
  id: string,
  patch: Partial<CategoryInput>,
): Promise<AdminCategory> {
  const res = await apiFetch<ApiCategory>(`/api/categories/${id}`, {
    method: "PATCH",
    body: patch,
  });
  return {
    ...mapCategory(res.data),
    packageCount: res.data.packageCount ?? 0,
  };
}

/** Server rejects with 409 while packages still use the category. */
export async function deleteCategory(id: string): Promise<{ id: string }> {
  const res = await apiFetch<{ id: string }>(`/api/categories/${id}`, {
    method: "DELETE",
  });
  return res.data;
}

/* ---- Bookings moderation ---- */

export interface AdminBookingsPage {
  bookings: AdminBooking[];
  total: number;
}

export async function fetchAdminBookings(query: {
  search?: string;
  manager?: string;
  status?: string;
  paymentStatus?: string;
  flagged?: boolean;
  from?: string;
  to?: string;
  limit?: number;
}): Promise<AdminBookingsPage> {
  const res = await apiFetch<ApiBookingDetail[]>("/api/admin/bookings", {
    query: {
      search: query.search?.trim() || undefined,
      manager: query.manager || undefined,
      status: query.status || undefined,
      paymentStatus: query.paymentStatus || undefined,
      flagged: query.flagged ? "true" : undefined,
      from: query.from || undefined,
      to: query.to || undefined,
      limit: query.limit ?? 100,
    },
  });
  return {
    bookings: res.data.map(mapManagerBooking),
    total: res.meta?.total ?? res.data.length,
  };
}

export async function fetchAdminBooking(id: string): Promise<AdminBooking> {
  const res = await apiFetch<ApiBookingDetail>(`/api/admin/bookings/${id}`);
  return mapManagerBooking(res.data);
}

/** Clears the flag + report note (also serves as "unflag"). */
export async function resolveBookingReport(
  id: string,
): Promise<AdminBooking> {
  const res = await apiFetch<ApiBookingDetail>(
    `/api/admin/bookings/${id}/resolve-report`,
    { method: "PATCH" },
  );
  return mapManagerBooking(res.data);
}

/** Suspend a fraudulent booking; server rejects Completed/paid ones. */
export async function adminCancelBooking(id: string): Promise<AdminBooking> {
  const res = await apiFetch<ApiBookingDetail>(
    `/api/admin/bookings/${id}/cancel`,
    { method: "PATCH" },
  );
  return mapManagerBooking(res.data);
}

/* ---- Transactions ---- */

/** Server status filter: Pending | Paid | Failed (no Refunded yet). */
export async function fetchAdminTransactions(
  status?: string,
): Promise<AdminTransaction[]> {
  const res = await apiFetch<ApiPayment[]>("/api/payments/admin", {
    query: { status: status || undefined },
  });
  return res.data.map(mapManagerPayment);
}

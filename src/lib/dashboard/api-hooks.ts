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

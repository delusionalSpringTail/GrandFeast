"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { seedDashboardData } from "./mock-data";
import type {
  Booking,
  BookingStatus,
  Category,
  CateringPackage,
  DashboardData,
  DashboardUser,
  Transaction,
  UserRole,
} from "./types";

/**
 * Client-synced dashboard state, seeded from mock data and persisted to
 * localStorage so actions reflect across overview + sub-pages instantly.
 *
 * TODO(real-db): swap the reducer actions for server actions / API calls
 * against Mongo collections; keep the same action names and signatures.
 * TODO(payment-gateway): `payBooking` simulates a successful charge —
 * plug the real gateway (bKash/Nagad/card) in there.
 */

const STORAGE_KEY = "grandfeast-dashboard-v1";

export interface DashboardActions {
  upsertPackage: (pkg: CateringPackage) => void;
  deletePackage: (id: string) => void;
  togglePackageVisibility: (id: string) => void;
  upsertCategory: (category: Category) => void;
  deleteCategory: (id: string) => void;
  /** Creates a Pending booking; returns the new booking id. */
  addBooking: (
    input: Omit<
      Booking,
      "id" | "ref" | "status" | "paymentStatus" | "createdAt" | "totalAmount"
    > & { totalAmount?: number },
  ) => string;
  updateBookingStatus: (id: string, status: BookingStatus) => void;
  cancelBooking: (id: string) => void;
  rejectBooking: (id: string, note?: string) => void;
  /** Simulated "Pay in Full" — marks Paid + records a transaction. */
  payBooking: (id: string, method?: string) => void;
  flagBooking: (id: string, note?: string) => void;
  unflagBooking: (id: string) => void;
  resolveReport: (id: string) => void;
  setUserRole: (id: string, role: UserRole) => void;
  setUserBlocked: (id: string, isBlocked: boolean) => void;
  approveManagerRequest: (id: string) => void;
  /** Customer asks for manager access (flips managerRequest on). */
  requestManagerAccess: (id: string) => void;
  declineManagerRequest: (id: string) => void;
  updateUserProfile: (id: string, patch: Partial<DashboardUser>) => void;
  resetDemoData: () => void;
}

export interface DashboardStore {
  data: DashboardData;
  actions: DashboardActions;
}

const DashboardStoreContext = createContext<DashboardStore | null>(null);

function isDashboardData(value: unknown): value is DashboardData {
  if (!value || typeof value !== "object") return false;
  const data = value as Partial<DashboardData>;
  return (
    Array.isArray(data.users) &&
    Array.isArray(data.categories) &&
    Array.isArray(data.packages) &&
    Array.isArray(data.bookings) &&
    Array.isArray(data.transactions)
  );
}

export function DataStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<DashboardData>(seedDashboardData);
  const hydrated = useRef(false);

  // Hydrate persisted demo state after mount (avoids SSR mismatch).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        // One-time sync from localStorage (external system) after mount.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (isDashboardData(parsed)) setData(parsed);
      }
    } catch {
      // Corrupt storage — keep the seed.
    }
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Storage full/blocked — state still works in memory.
    }
  }, [data]);

  const patchBooking = useCallback(
    (id: string, patch: Partial<Booking>) =>
      setData((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === id ? { ...b, ...patch } : b,
        ),
      })),
    [],
  );

  const patchUser = useCallback(
    (id: string, patch: Partial<DashboardUser>) =>
      setData((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === id ? { ...u, ...patch } : u)),
      })),
    [],
  );

  const actions = useMemo<DashboardActions>(
    () => ({
      upsertPackage: (pkg) =>
        setData((prev) => ({
          ...prev,
          packages: prev.packages.some((p) => p.id === pkg.id)
            ? prev.packages.map((p) => (p.id === pkg.id ? pkg : p))
            : [pkg, ...prev.packages],
        })),
      deletePackage: (id) =>
        setData((prev) => ({
          ...prev,
          packages: prev.packages.filter((p) => p.id !== id),
        })),
      togglePackageVisibility: (id) =>
        setData((prev) => ({
          ...prev,
          packages: prev.packages.map((p) =>
            p.id === id ? { ...p, visible: !p.visible } : p,
          ),
        })),
      upsertCategory: (category) =>
        setData((prev) => ({
          ...prev,
          categories: prev.categories.some((c) => c.id === category.id)
            ? prev.categories.map((c) =>
                c.id === category.id ? category : c,
              )
            : [...prev.categories, category],
        })),
      deleteCategory: (id) =>
        setData((prev) => ({
          ...prev,
          categories: prev.categories.filter((c) => c.id !== id),
        })),
      addBooking: (input) => {
        const id = `bk-${Date.now()}`;
        setData((prev) => {
          const pkg = prev.packages.find((p) => p.id === input.packageId);
          const totalAmount =
            input.totalAmount ??
            (pkg ? pkg.pricePerGuest * input.guestCount : 0);
          const booking: Booking = {
            ...input,
            id,
            ref: `GF-${1045 + prev.bookings.length}`,
            status: "Pending",
            paymentStatus: "Awaiting Payment",
            totalAmount,
            createdAt: new Date().toISOString().slice(0, 10),
          };
          return { ...prev, bookings: [booking, ...prev.bookings] };
        });
        return id;
      },
      updateBookingStatus: (id, status) => patchBooking(id, { status }),
      cancelBooking: (id) => patchBooking(id, { status: "Cancelled" }),
      rejectBooking: (id, note) =>
        patchBooking(id, { status: "Rejected", rejectionNote: note }),
      payBooking: (id, method = "Card") =>
        setData((prev) => {
          const booking = prev.bookings.find((b) => b.id === id);
          if (!booking || booking.paymentStatus === "Paid") return prev;
          // TODO(payment-gateway): charge here; only record on success.
          const transaction: Transaction = {
            id: `txn-${Date.now()}`,
            ref: `TXN-${9012 + prev.transactions.length}`,
            bookingId: booking.id,
            customerId: booking.customerId,
            managerId: booking.managerId,
            amount: booking.totalAmount,
            status: "Successful",
            method,
            createdAt: new Date().toISOString(),
          };
          return {
            ...prev,
            bookings: prev.bookings.map((b) =>
              b.id === id ? { ...b, paymentStatus: "Paid" as const } : b,
            ),
            transactions: [transaction, ...prev.transactions],
          };
        }),
      flagBooking: (id, note) =>
        patchBooking(id, { flagged: true, reportNote: note }),
      unflagBooking: (id) => patchBooking(id, { flagged: false }),
      resolveReport: (id) =>
        patchBooking(id, { flagged: false, reportNote: undefined }),
      setUserRole: (id, role) => patchUser(id, { role }),
      setUserBlocked: (id, isBlocked) => patchUser(id, { isBlocked }),
      approveManagerRequest: (id) =>
        patchUser(id, { role: "manager", managerRequest: false }),
      declineManagerRequest: (id) => patchUser(id, { managerRequest: false }),
      // TODO(real-db): wire to the requestManagerRole server action.
      requestManagerAccess: (id) => patchUser(id, { managerRequest: true }),
      updateUserProfile: (id, patch) => patchUser(id, patch),
      resetDemoData: () => {
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore
        }
        setData(seedDashboardData);
      },
    }),
    [patchBooking, patchUser],
  );

  const value = useMemo(() => ({ data, actions }), [data, actions]);

  return (
    <DashboardStoreContext.Provider value={value}>
      {children}
    </DashboardStoreContext.Provider>
  );
}

export function useDashboardStore(): DashboardStore {
  const store = useContext(DashboardStoreContext);
  if (!store) {
    throw new Error(
      "useDashboardStore must be used inside <DataStoreProvider> (dashboard shell).",
    );
  }
  return store;
}

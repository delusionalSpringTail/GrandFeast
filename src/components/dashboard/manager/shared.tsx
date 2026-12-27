"use client";

import { useMemo, useState } from "react";
import { BadgeCheck, CalendarDays, MapPin, Users } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { useDashboardStore } from "@/lib/dashboard/data-store-provider";
import { formatCurrency, formatDate } from "@/lib/dashboard/format";
import { DEMO_MANAGER_ID } from "@/lib/dashboard/mock-data";
import type {
  Booking,
  CateringPackage,
  DashboardData,
  DashboardUser,
} from "@/lib/dashboard/types";
import { UserCell, labelCls } from "../admin/shared";

/**
 * Manager workspace scope. Every manager page reads through this hook so
 * packages/bookings/transactions are strictly the signed-in manager's.
 *
 * TODO(real-db): DEMO_MANAGER_ID is the seeded persona — map it to the
 * Better Auth session user id when real collections land.
 */
export function useManagerScope() {
  const { data, actions } = useDashboardStore();
  return useMemo(() => {
    const packages = data.packages.filter(
      (p) => p.managerId === DEMO_MANAGER_ID,
    );
    const bookings = data.bookings.filter(
      (b) => b.managerId === DEMO_MANAGER_ID,
    );
    const transactions = data.transactions.filter(
      (t) => t.managerId === DEMO_MANAGER_ID,
    );
    const me = data.users.find((u) => u.id === DEMO_MANAGER_ID);
    return { data, actions, packages, bookings, transactions, me };
  }, [data, actions]);
}

export function userById(
  data: DashboardData,
  id: string,
): DashboardUser | undefined {
  return data.users.find((u) => u.id === id);
}

export function packageById(
  data: DashboardData,
  id: string,
): CateringPackage | undefined {
  return data.packages.find((p) => p.id === id);
}

export function categoryName(data: DashboardData, id: string): string {
  return data.categories.find((c) => c.id === id)?.name ?? "Uncategorised";
}

/** Fixed-price explainer — prices are never negotiated. */
export function FixedPriceNote({ className }: { className?: string }) {
  return (
    <p
      className={`flex items-start gap-2 rounded-2xl border border-border/80 bg-accent/50 px-4 py-3 text-sm text-accent-foreground ${className ?? ""}`}
    >
      <BadgeCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>
        Prices are fixed — every total is calculated from the package price
        per guest × guest count and cannot be negotiated.
      </span>
    </p>
  );
}

/** Compact booking summary used by overview, bookings, and events. */
export function BookingMeta({
  booking,
  data,
}: {
  booking: Booking;
  data: DashboardData;
}) {
  const pkg = packageById(data, booking.packageId);
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-medium text-foreground">
          {pkg?.name ?? "Package removed"}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {booking.ref}
        </span>
        <StatusBadge status={booking.status} />
        {booking.status === "Completed" &&
        booking.paymentStatus !== "Paid" ? (
          <StatusBadge status="Awaiting Payment" />
        ) : null}
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <CalendarDays aria-hidden="true" className="size-3.5" />
          {formatDate(booking.eventDate)} · {booking.eventTime}
        </span>
        <span className="inline-flex items-center gap-1">
          <Users aria-hidden="true" className="size-3.5" />
          <span className="tabular-nums">{booking.guestCount} guests</span>
        </span>
        <span className="inline-flex min-w-0 items-center gap-1">
          <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="truncate">{booking.venue}</span>
        </span>
      </div>
      {pkg ? (
        <p className="mt-1 text-xs text-muted-foreground tabular-nums">
          {formatCurrency(pkg.pricePerGuest)} × {booking.guestCount} guests ={" "}
          <span className="font-semibold text-foreground">
            {formatCurrency(booking.totalAmount)}
          </span>
        </p>
      ) : null}
    </div>
  );
}

export function CustomerCell({
  booking,
  data,
}: {
  booking: Booking;
  data: DashboardData;
}) {
  return <UserCell user={userById(data, booking.customerId)} />;
}

/** Accept / reject controls for a Pending booking request. */
export function BookingRequestActions({
  booking,
  onReject,
}: {
  booking: Booking;
  onReject: (booking: Booking) => void;
}) {
  const { actions } = useDashboardStore();
  if (booking.status !== "Pending") return null;
  return (
    <div className="flex shrink-0 flex-wrap gap-2">
      <Button
        type="button"
        size="sm"
        className="rounded-full"
        onClick={() => {
          actions.updateBookingStatus(booking.id, "Confirmed");
          toast.success(`Booking ${booking.ref} confirmed`);
        }}
      >
        Accept
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="rounded-full"
        onClick={() => onReject(booking)}
      >
        Reject
      </Button>
    </div>
  );
}

/** Reject-with-optional-note dialog shared by overview + bookings. */
export function RejectBookingDialog({
  booking,
  onClose,
}: {
  booking: Booking | null;
  onClose: () => void;
}) {
  const { actions } = useDashboardStore();
  const [note, setNote] = useState("");

  return (
    <Dialog
      open={booking !== null}
      onOpenChange={(open) => {
        if (!open) {
          setNote("");
          onClose();
        }
      }}
    >
      <DialogContent className="rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reject booking {booking?.ref}?</DialogTitle>
          <DialogDescription>
            The customer will see this request as rejected. You can add a
            short note explaining why.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <label htmlFor="reject-note" className={labelCls}>
            Rejection note (optional)
          </label>
          <Textarea
            id="reject-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Fully booked that weekend — sorry!"
            rows={3}
            className="rounded-xl"
          />
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            onClick={() => {
              setNote("");
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="rounded-full"
            onClick={() => {
              if (!booking) return;
              actions.rejectBooking(booking.id, note.trim() || undefined);
              toast.success(`Booking ${booking.ref} rejected`);
              setNote("");
              onClose();
            }}
          >
            Reject request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

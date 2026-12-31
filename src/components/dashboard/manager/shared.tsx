"use client";

import { useState } from "react";
import {
  BadgeCheck,
  CalendarDays,
  LoaderCircle,
  MapPin,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { useSession } from "@/lib/auth-client";
import {
  decideBooking,
  type ManagerBooking,
} from "@/lib/dashboard/api-hooks";
import { formatCurrency, formatDate } from "@/lib/dashboard/format";
import type { Category } from "@/lib/dashboard/types";
import { labelCls, UserCell } from "../admin/shared";

// Loading/error states are shared with the customer dashboard.
export { DashboardError, DashboardLoading } from "../user/shared";

/** Real signed-in manager identity (Better Auth session). */
export function useManagerIdentity() {
  const { data: session, isPending } = useSession();
  return { user: session?.user ?? null, isPending };
}

export function categoryName(categories: Category[], id: string): string {
  return categories.find((c) => c.id === id)?.name ?? "Uncategorised";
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

/** Compact booking summary from the booking's own snapshot data. */
export function BookingMeta({ booking }: { booking: ManagerBooking }) {
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-medium text-foreground">
          {booking.packageName}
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
          {formatDate(booking.eventDate)}
          {booking.eventTime ? ` · ${booking.eventTime}` : ""}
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
      {booking.pricePerGuest ? (
        <p className="mt-1 text-xs text-muted-foreground tabular-nums">
          {formatCurrency(booking.pricePerGuest)} × {booking.guestCount}{" "}
          guests ={" "}
          <span className="font-semibold text-foreground">
            {formatCurrency(booking.totalAmount)}
          </span>
        </p>
      ) : null}
    </div>
  );
}

/**
 * Customer cell. The API does not embed the customer on manager bookings
 * yet, so fall back to a generic cell keyed by the customer id suffix.
 */
export function CustomerCell({ booking }: { booking: ManagerBooking }) {
  if (booking.customer) return <UserCell user={booking.customer} />;
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <Avatar className="size-9 shrink-0">
        <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">
          C
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0">
        <span className="block truncate font-medium text-foreground">
          Customer
        </span>
        <span className="block truncate text-xs text-muted-foreground tabular-nums">
          {booking.customerId
            ? `ID …${booking.customerId.slice(-6)}`
            : "GrandFeast customer"}
        </span>
      </span>
    </span>
  );
}

/** Accept / reject controls for a Pending booking request. */
export function BookingRequestActions({
  booking,
  onReject,
  onChanged,
}: {
  booking: ManagerBooking;
  onReject: (booking: ManagerBooking) => void;
  onChanged: () => void | Promise<void>;
}) {
  const [accepting, setAccepting] = useState(false);
  if (booking.status !== "Pending") return null;

  async function accept() {
    if (accepting) return;
    setAccepting(true);
    try {
      await decideBooking(booking.id, "Confirmed");
      toast.success(`Booking ${booking.ref} confirmed`);
      await onChanged();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not confirm the booking. Please retry.",
      );
    } finally {
      setAccepting(false);
    }
  }

  return (
    <div className="flex shrink-0 flex-wrap gap-2">
      <Button
        type="button"
        size="sm"
        className="rounded-full"
        disabled={accepting}
        onClick={() => void accept()}
      >
        {accepting ? (
          <LoaderCircle aria-hidden="true" className="animate-spin" />
        ) : null}
        Accept
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="rounded-full"
        disabled={accepting}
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
  onChanged,
}: {
  booking: ManagerBooking | null;
  onClose: () => void;
  onChanged: () => void | Promise<void>;
}) {
  const [note, setNote] = useState("");
  const [rejecting, setRejecting] = useState(false);

  function close() {
    setNote("");
    onClose();
  }

  async function reject() {
    if (!booking || rejecting) return;
    setRejecting(true);
    try {
      await decideBooking(booking.id, "Rejected", note.trim() || undefined);
      toast.success(`Booking ${booking.ref} rejected`);
      close();
      await onChanged();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not reject the booking. Please retry.",
      );
    } finally {
      setRejecting(false);
    }
  }

  return (
    <Dialog
      open={booking !== null}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reject booking {booking?.ref}?</DialogTitle>
          <DialogDescription>
            The customer will see this request as rejected. You can add a
            short note explaining why. The fixed total of{" "}
            {booking ? formatCurrency(booking.totalAmount) : ""} cannot be
            changed — rejecting is the only alternative to accepting as-is.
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
            disabled={rejecting}
            onClick={close}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="rounded-full"
            disabled={rejecting}
            onClick={() => void reject()}
          >
            {rejecting ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : null}
            Reject request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { useState } from "react";
import {
  BadgeCheck,
  CalendarDays,
  CreditCard,
  Leaf,
  LoaderCircle,
  MapPin,
  TriangleAlert,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { EmptyState } from "@/components/dashboard/empty-state";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { useSession } from "@/lib/auth-client";
import {
  cancelBooking,
  startCheckout,
  type CustomerBooking,
} from "@/lib/dashboard/api-hooks";
import { formatCurrency, formatDate } from "@/lib/dashboard/format";
import type {
  Booking,
  CateringPackage,
  MenuItem,
  MenuItemCategory,
} from "@/lib/dashboard/types";

export const ACTIVE_STATUSES = [
  "Confirmed",
  "Preparation",
  "In Progress",
] as const;

/** Real signed-in customer identity (Better Auth session). */
export function useCustomerIdentity() {
  const { data: session, isPending } = useSession();
  return { user: session?.user ?? null, isPending };
}

export function isPayable(booking: Booking): boolean {
  return booking.status === "Completed" && booking.paymentStatus !== "Paid";
}

/** Skeleton while a dashboard resource loads. */
export function DashboardLoading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label={label}>
      <div className="h-9 w-56 animate-pulse rounded-full bg-accent" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-3xl bg-accent/70" />
        ))}
      </div>
      <div className="h-56 animate-pulse rounded-3xl bg-accent/50" />
    </div>
  );
}

/** Inline error with retry — used when an API resource fails to load. */
export function DashboardError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <EmptyState
      icon={TriangleAlert}
      title="Couldn't load this page"
      description={message}
      action={
        <Button type="button" className="rounded-full" onClick={onRetry}>
          Try again
        </Button>
      }
    />
  );
}

/** Compact booking summary from the booking's own snapshot data. */
export function BookingMeta({ booking }: { booking: CustomerBooking }) {
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-medium text-foreground">{booking.packageName}</span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {booking.ref}
        </span>
        <StatusBadge status={booking.status} />
        {isPayable(booking) ? <StatusBadge status="Awaiting Payment" /> : null}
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
          {formatCurrency(booking.pricePerGuest)} × {booking.guestCount} guests ={" "}
          <span className="font-semibold text-foreground">
            {formatCurrency(booking.totalAmount)}
          </span>
        </p>
      ) : null}
    </div>
  );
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

const COURSE_ORDER: MenuItemCategory[] = [
  "Starter",
  "Main",
  "Side",
  "Dessert",
  "Drink",
];

/** Menu items grouped by course, in serving order. */
export function MenuItemsGrouped({
  pkg,
  items,
}: {
  pkg?: CateringPackage;
  items?: MenuItem[];
}) {
  const menuItems = items ?? pkg?.menuItems ?? [];
  const groups = COURSE_ORDER.map((course) => ({
    course,
    items: menuItems.filter((item) => item.category === course),
  })).filter((group) => group.items.length > 0);

  if (groups.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Menu details coming soon — ask the manager for the full list.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {groups.map(({ course, items: courseItems }) => (
        <div key={course}>
          <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {course}s
          </h4>
          <ul className="mt-2 space-y-2">
            {courseItems.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-foreground">
                    {item.name}
                  </span>
                  {item.description ? (
                    <span className="block text-xs text-muted-foreground">
                      {item.description}
                    </span>
                  ) : null}
                </span>
                {item.dietaryTag ? (
                  <Badge
                    variant="secondary"
                    className="shrink-0 rounded-full bg-accent text-[11px] font-medium text-accent-foreground"
                  >
                    <Leaf aria-hidden="true" className="size-3" />
                    {item.dietaryTag}
                  </Badge>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * "Pay in Full" — only for Completed + unpaid bookings. Creates a Stripe
 * Checkout session via the API and redirects the browser to it.
 */
export function PayInFullButton({
  booking,
  size = "sm",
  className,
}: {
  booking: Booking;
  size?: "sm" | "default";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!isPayable(booking)) return null;

  async function pay() {
    setBusy(true);
    try {
      const checkoutUrl = await startCheckout(booking.id);
      window.location.href = checkoutUrl;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not start checkout. Please retry.",
      );
      setBusy(false);
      setOpen(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        size={size}
        disabled={busy}
        className={`rounded-full ${className ?? ""}`}
        onClick={() => setOpen(true)}
      >
        {busy ? (
          <LoaderCircle aria-hidden="true" className="animate-spin" />
        ) : (
          <CreditCard aria-hidden="true" />
        )}
        Pay in Full · {formatCurrency(booking.totalAmount)}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Pay ${formatCurrency(booking.totalAmount)} for ${booking.ref}?`}
        description="This settles the full fixed total for your completed event. You'll be redirected to Stripe's secure checkout to pay by card."
        confirmLabel="Continue to Stripe"
        onConfirm={() => void pay()}
      />
    </>
  );
}

/** Cancel a still-Pending request via the API (hidden once confirmed). */
export function CancelBookingButton({
  booking,
  size = "sm",
  className,
  onChanged,
}: {
  booking: Booking;
  size?: "sm" | "default";
  className?: string;
  onChanged?: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  if (booking.status !== "Pending") return null;

  async function cancel() {
    setBusy(true);
    try {
      await cancelBooking(booking.id);
      toast.success(`Booking request ${booking.ref} cancelled`);
      setOpen(false);
      await onChanged?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not cancel. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        size={size}
        variant="outline"
        disabled={busy}
        className={`rounded-full ${className ?? ""}`}
        onClick={() => setOpen(true)}
      >
        {busy ? (
          <LoaderCircle aria-hidden="true" className="animate-spin" />
        ) : (
          <XCircle aria-hidden="true" />
        )}
        Cancel request
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Cancel booking request ${booking.ref}?`}
        description="The manager will no longer see this request. This cannot be undone."
        confirmLabel="Cancel request"
        destructive
        onConfirm={() => void cancel()}
      />
    </>
  );
}

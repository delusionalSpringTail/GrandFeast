"use client";

import { useMemo, useState } from "react";
import { CreditCard, Leaf, XCircle } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { useDashboardStore } from "@/lib/dashboard/data-store-provider";
import { formatCurrency } from "@/lib/dashboard/format";
import { DEMO_CUSTOMER_ID } from "@/lib/dashboard/mock-data";
import type {
  Booking,
  CateringPackage,
  MenuItemCategory,
} from "@/lib/dashboard/types";
import { categoryName, packageById, userById } from "../manager/shared";

export { categoryName, packageById, userById };

export const ACTIVE_STATUSES = [
  "Confirmed",
  "Preparation",
  "In Progress",
] as const;

/**
 * Customer workspace scope — strictly the signed-in customer's own
 * bookings/transactions, plus the visible package catalog.
 *
 * TODO(real-db): DEMO_CUSTOMER_ID is the seeded persona — map it to the
 * Better Auth session user id when real collections land.
 */
export function useCustomerScope() {
  const { data, actions } = useDashboardStore();
  return useMemo(() => {
    const bookings = data.bookings
      .filter((b) => b.customerId === DEMO_CUSTOMER_ID)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const transactions = data.transactions
      .filter((t) => t.customerId === DEMO_CUSTOMER_ID)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const catalog = data.packages.filter((p) => p.visible);
    const me = data.users.find((u) => u.id === DEMO_CUSTOMER_ID);
    return { data, actions, bookings, transactions, catalog, me };
  }, [data, actions]);
}

export function isPayable(booking: Booking): boolean {
  return booking.status === "Completed" && booking.paymentStatus !== "Paid";
}

const COURSE_ORDER: MenuItemCategory[] = [
  "Starter",
  "Main",
  "Side",
  "Dessert",
  "Drink",
];

/** Package menu items grouped by course, in serving order. */
export function MenuItemsGrouped({ pkg }: { pkg: CateringPackage }) {
  const groups = COURSE_ORDER.map((course) => ({
    course,
    items: pkg.menuItems.filter((item) => item.category === course),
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
      {groups.map(({ course, items }) => (
        <div key={course}>
          <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {course}s
          </h4>
          <ul className="mt-2 space-y-2">
            {items.map((item) => (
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
 * "Pay in Full" — only rendered for Completed + unpaid bookings.
 * TODO(payment-gateway): payBooking simulates the charge in the store.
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
  const { actions } = useDashboardStore();
  const [open, setOpen] = useState(false);
  if (!isPayable(booking)) return null;

  return (
    <>
      <Button
        type="button"
        size={size}
        className={`rounded-full ${className ?? ""}`}
        onClick={() => setOpen(true)}
      >
        <CreditCard aria-hidden="true" />
        Pay in Full · {formatCurrency(booking.totalAmount)}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Pay ${formatCurrency(booking.totalAmount)} for ${booking.ref}?`}
        description="This settles the full fixed total for your completed event. Payment is simulated in this demo — no real charge is made."
        confirmLabel="Pay in Full"
        onConfirm={() => {
          actions.payBooking(booking.id);
          toast.success(`Payment successful for booking ${booking.ref}`);
        }}
      />
    </>
  );
}

/** Cancel a still-Pending request (hidden once confirmed). */
export function CancelBookingButton({
  booking,
  size = "sm",
  className,
}: {
  booking: Booking;
  size?: "sm" | "default";
  className?: string;
}) {
  const { actions } = useDashboardStore();
  const [open, setOpen] = useState(false);
  if (booking.status !== "Pending") return null;

  return (
    <>
      <Button
        type="button"
        size={size}
        variant="outline"
        className={`rounded-full ${className ?? ""}`}
        onClick={() => setOpen(true)}
      >
        <XCircle aria-hidden="true" />
        Cancel request
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Cancel booking request ${booking.ref}?`}
        description="The manager will no longer see this request. This cannot be undone."
        confirmLabel="Cancel request"
        destructive
        onConfirm={() => {
          actions.cancelBooking(booking.id);
          toast.success(`Booking request ${booking.ref} cancelled`);
        }}
      />
    </>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarSearch, ReceiptText } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/dashboard/empty-state";
import { EventStepper } from "@/components/dashboard/event-stepper";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { formatCurrency, formatDateTime } from "@/lib/dashboard/format";
import type { Booking } from "@/lib/dashboard/types";
import { PageHeader, tableWrapCls } from "../admin/shared";
import { BookingMeta, packageById, userById } from "../manager/shared";
import {
  ACTIVE_STATUSES,
  CancelBookingButton,
  PayInFullButton,
  useCustomerScope,
} from "./shared";

const TABS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "closed", label: "Cancelled / Rejected" },
  { value: "payments", label: "Payment History" },
] as const;

type TabValue = (typeof TABS)[number]["value"];

function matchesTab(booking: Booking, tab: TabValue): boolean {
  switch (tab) {
    case "all":
      return true;
    case "pending":
      return booking.status === "Pending";
    case "active":
      return (ACTIVE_STATUSES as readonly string[]).includes(booking.status);
    case "completed":
      return booking.status === "Completed";
    case "closed":
      return booking.status === "Cancelled" || booking.status === "Rejected";
    default:
      return false;
  }
}

export function UserBookings() {
  const { data, bookings, transactions } = useCustomerScope();
  const [tab, setTab] = useState<TabValue>("all");

  const counts = useMemo(() => {
    const map = new Map<TabValue, number>();
    for (const t of TABS) {
      map.set(
        t.value,
        t.value === "payments"
          ? transactions.length
          : bookings.filter((b) => matchesTab(b, t.value)).length,
      );
    }
    return map;
  }, [bookings, transactions]);

  const visible = bookings.filter((b) => matchesTab(b, tab));

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Bookings"
        description="Track requests, follow your event's progress, and pay once it's completed."
        action={
          <Link
            href="/dashboard/user/packages"
            className={`${buttonVariants()} rounded-full`}
          >
            Explore Packages
          </Link>
        }
      />

      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as TabValue)}
        className="min-w-0"
      >
        <div className="overflow-x-auto pb-1">
          <TabsList className="rounded-full">
            {TABS.map((t) => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className="rounded-full whitespace-nowrap"
              >
                {t.label}
                <span className="text-xs text-muted-foreground tabular-nums">
                  {counts.get(t.value) ?? 0}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>

      {tab === "payments" ? (
        transactions.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No payments yet"
            description="Payments appear here once a completed event is paid in full."
          />
        ) : (
          <div className={tableWrapCls}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Transaction</TableHead>
                  <TableHead>Booking</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((txn) => {
                  const booking = bookings.find((b) => b.id === txn.bookingId);
                  return (
                    <TableRow key={txn.id}>
                      <TableCell className="font-medium tabular-nums">
                        {txn.ref}
                      </TableCell>
                      <TableCell>
                        {booking ? (
                          <Link
                            href={`/dashboard/user/bookings/${booking.id}`}
                            className="font-medium text-primary underline-offset-4 hover:underline"
                          >
                            {booking.ref}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell>{txn.method}</TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatDateTime(txn.createdAt)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={txn.status} />
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatCurrency(txn.amount)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )
      ) : visible.length === 0 ? (
        <EmptyState
          icon={CalendarSearch}
          title="Nothing here yet"
          description={
            tab === "all"
              ? "Explore catering packages and send your first booking request."
              : "No bookings in this stage right now."
          }
          action={
            <Link
              href="/dashboard/user/packages"
              className={`${buttonVariants()} rounded-full`}
            >
              Explore Packages
            </Link>
          }
        />
      ) : (
        <ul className="space-y-4">
          {visible.map((booking) => {
            const manager = userById(data, booking.managerId);
            const pkg = packageById(data, booking.packageId);
            return (
              <li key={booking.id}>
                <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
                  <CardContent className="space-y-4 p-5">
                    <div className="flex flex-wrap items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <BookingMeta booking={booking} data={data} />
                        <p className="mt-1 text-xs text-muted-foreground">
                          {manager?.businessName ?? manager?.name ?? "Manager"}
                          {pkg
                            ? ` · ${formatCurrency(pkg.pricePerGuest)} per guest`
                            : ""}
                        </p>
                      </div>
                      {booking.paymentStatus === "Paid" ? (
                        <StatusBadge status="Paid" />
                      ) : null}
                    </div>

                    {(ACTIVE_STATUSES as readonly string[]).includes(
                      booking.status,
                    ) || booking.status === "Completed" ? (
                      <EventStepper status={booking.status} />
                    ) : null}

                    {booking.status === "Rejected" &&
                    booking.rejectionNote ? (
                      <p className="rounded-2xl border border-destructive/25 bg-destructive/8 px-4 py-3 text-sm text-destructive">
                        {booking.rejectionNote}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/dashboard/user/bookings/${booking.id}`}
                        className={`${buttonVariants({ variant: "outline", size: "sm" })} rounded-full`}
                      >
                        View details
                      </Link>
                      <PayInFullButton booking={booking} />
                      <CancelBookingButton booking={booking} />
                      {booking.status !== "Pending" &&
                      booking.status !== "Completed" &&
                      booking.status !== "Cancelled" &&
                      booking.status !== "Rejected" ? (
                        <span className="text-xs text-muted-foreground">
                          Confirmed bookings can&apos;t be cancelled online —
                          contact your manager.
                        </span>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

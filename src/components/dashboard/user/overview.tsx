"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Inbox,
  Wallet,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/dashboard/empty-state";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { formatCurrency, formatDate } from "@/lib/dashboard/format";
import { PageHeader } from "../admin/shared";
import { BookingMeta } from "../manager/shared";
import {
  ACTIVE_STATUSES,
  PayInFullButton,
  isPayable,
  useCustomerScope,
} from "./shared";

export function UserOverview() {
  const { data, bookings, transactions, me } = useCustomerScope();

  const pending = bookings.filter((b) => b.status === "Pending");
  const confirmed = bookings.filter((b) =>
    (ACTIVE_STATUSES as readonly string[]).includes(b.status),
  );
  const completed = bookings.filter((b) => b.status === "Completed");
  const totalPaid = transactions
    .filter((t) => t.status === "Successful")
    .reduce((sum, t) => sum + t.amount, 0);
  const recent = bookings.slice(0, 5);
  const payableCount = bookings.filter(isPayable).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={me ? `Welcome back, ${me.name.split(" ")[0]}` : "Your Overview"}
        description="Your catering bookings, payments, and upcoming events at a glance."
        action={
          <Link
            href="/dashboard/user/packages"
            className={`${buttonVariants()} rounded-full`}
          >
            Explore Packages
            <ArrowRight aria-hidden="true" />
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total Bookings" value={bookings.length} icon={Inbox} />
        <StatCard
          label="Pending Requests"
          value={pending.length}
          icon={CalendarClock}
          hint="Waiting on manager approval"
        />
        <StatCard
          label="Confirmed Bookings"
          value={confirmed.length}
          icon={CalendarCheck}
          hint="Includes events in preparation"
        />
        <StatCard
          label="Completed Events"
          value={completed.length}
          icon={CheckCircle2}
          hint={
            payableCount > 0
              ? `${payableCount} awaiting payment`
              : "All settled"
          }
        />
        <StatCard
          label="Total Amount Paid"
          value={formatCurrency(totalPaid)}
          icon={Wallet}
        />
      </div>

      <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-base">Recent Bookings</CardTitle>
          <Link
            href="/dashboard/user/bookings"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            View all bookings
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <EmptyState
              title="No bookings yet"
              description="Explore catering packages and send your first booking request."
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
            <ul className="divide-y divide-border/70">
              {recent.map((booking) => (
                <li
                  key={booking.id}
                  className="flex flex-wrap items-center gap-3 py-4 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <BookingMeta booking={booking} data={data} />
                    <p className="mt-1 text-xs text-muted-foreground">
                      Requested {formatDate(booking.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {booking.paymentStatus === "Paid" ? (
                      <StatusBadge status="Paid" />
                    ) : null}
                    {isPayable(booking) ? (
                      <PayInFullButton booking={booking} />
                    ) : null}
                    <Link
                      href={`/dashboard/user/bookings/${booking.id}`}
                      className={`${buttonVariants({ variant: "outline", size: "sm" })} rounded-full`}
                    >
                      Details
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {payableCount > 0 ? (
        <p className="flex items-start gap-2 rounded-2xl border border-border/80 bg-accent/50 px-4 py-3 text-sm text-accent-foreground">
          <CreditCard aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>
            You have {payableCount} completed{" "}
            {payableCount === 1 ? "event" : "events"} awaiting payment — use
            Pay in Full to settle the fixed total.
          </span>
        </p>
      ) : null}
    </div>
  );
}

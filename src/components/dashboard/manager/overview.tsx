"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Inbox,
  Package,
  Wallet,
  WalletCards,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/dashboard/empty-state";
import { EventStepper } from "@/components/dashboard/event-stepper";
import { StatCard } from "@/components/dashboard/stat-card";
import { formatCurrency } from "@/lib/dashboard/format";
import type { Booking } from "@/lib/dashboard/types";
import { PageHeader } from "../admin/shared";
import {
  BookingMeta,
  BookingRequestActions,
  CustomerCell,
  RejectBookingDialog,
  useManagerScope,
} from "./shared";

const ACTIVE = ["Confirmed", "Preparation", "In Progress"] as const;

export function ManagerOverview() {
  const { data, packages, bookings, transactions, me } = useManagerScope();
  const [rejectTarget, setRejectTarget] = useState<Booking | null>(null);

  const pending = useMemo(
    () =>
      bookings
        .filter((b) => b.status === "Pending")
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate)),
    [bookings],
  );
  const upcoming = useMemo(
    () =>
      bookings
        .filter((b) => (ACTIVE as readonly string[]).includes(b.status))
        .sort((a, b) =>
          `${a.eventDate}T${a.eventTime}`.localeCompare(
            `${b.eventDate}T${b.eventTime}`,
          ),
        )
        .slice(0, 5),
    [bookings],
  );
  const completed = bookings.filter((b) => b.status === "Completed");
  const awaiting = completed.filter((b) => b.paymentStatus !== "Paid");
  const revenue = transactions
    .filter((t) => t.status === "Successful")
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={me?.businessName ?? "Manager Studio"}
        description="Your packages, booking requests, events, and revenue at a glance."
        action={
          <Link
            href="/dashboard/manager/packages"
            className={`${buttonVariants()} rounded-full`}
          >
            New package
            <ArrowRight aria-hidden="true" />
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Total Packages"
          value={packages.length}
          icon={Package}
          hint={`${packages.filter((p) => p.visible).length} visible to customers`}
        />
        <StatCard
          label="Booking Requests"
          value={pending.length}
          icon={Inbox}
          hint="Waiting for your response"
        />
        <StatCard
          label="Confirmed Bookings"
          value={
            bookings.filter((b) =>
              (ACTIVE as readonly string[]).includes(b.status),
            ).length
          }
          icon={CalendarCheck}
          hint="Confirmed, in preparation, or live"
        />
        <StatCard
          label="Completed Events"
          value={completed.length}
          icon={CheckCircle2}
        />
        <StatCard
          label="Total Revenue"
          value={formatCurrency(revenue)}
          icon={Wallet}
          hint="Successful payments received"
        />
        <StatCard
          label="Events Awaiting Payment"
          value={awaiting.length}
          icon={WalletCards}
          hint={
            awaiting.length
              ? `${formatCurrency(awaiting.reduce((s, b) => s + b.totalAmount, 0))} outstanding`
              : "All completed events settled"
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle className="text-base">Pending requests</CardTitle>
            <Link
              href="/dashboard/manager/bookings"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              View all
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {pending.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="No pending requests"
                description="New booking requests for your packages will appear here."
                className="py-10"
              />
            ) : (
              pending.slice(0, 4).map((booking) => (
                <div
                  key={booking.id}
                  className="rounded-2xl border border-border/80 p-4"
                >
                  <CustomerCell booking={booking} data={data} />
                  <div className="mt-3">
                    <BookingMeta booking={booking} data={data} />
                  </div>
                  <div className="mt-3">
                    <BookingRequestActions
                      booking={booking}
                      onReject={setRejectTarget}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle className="text-base">Upcoming events</CardTitle>
            <Link
              href="/dashboard/manager/events"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              Manage events
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcoming.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="Nothing on the calendar"
                description="Accept a booking request and the event will show up here."
                className="py-10"
              />
            ) : (
              upcoming.map((booking) => (
                <div
                  key={booking.id}
                  className="rounded-2xl border border-border/80 p-4"
                >
                  <BookingMeta booking={booking} data={data} />
                  <div className="mt-3">
                    <EventStepper status={booking.status} />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <RejectBookingDialog
        booking={rejectTarget}
        onClose={() => setRejectTarget(null)}
      />
    </div>
  );
}

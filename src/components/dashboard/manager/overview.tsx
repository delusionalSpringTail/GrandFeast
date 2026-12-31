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
import { BarChart } from "@/components/dashboard/bar-chart";
import { EmptyState } from "@/components/dashboard/empty-state";
import { EventStepper } from "@/components/dashboard/event-stepper";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  fetchManagerAnalytics,
  fetchManagerBookings,
  fetchManagerProfile,
  useApiResource,
  type ManagerBooking,
} from "@/lib/dashboard/api-hooks";
import { formatCurrency } from "@/lib/dashboard/format";
import { PageHeader } from "../admin/shared";
import {
  BookingMeta,
  BookingRequestActions,
  CustomerCell,
  DashboardError,
  DashboardLoading,
  RejectBookingDialog,
  useManagerIdentity,
} from "./shared";

const ACTIVE = ["Confirmed", "Preparation", "In Progress"] as const;

function monthLabel(month: string): string {
  const [year, m] = month.split("-").map(Number);
  if (!year || !m) return month;
  return new Date(year, m - 1, 1).toLocaleDateString("en-GB", {
    month: "short",
    year: "2-digit",
  });
}

export function ManagerOverview() {
  const { user } = useManagerIdentity();
  const statsRes = useApiResource("manager-analytics", fetchManagerAnalytics);
  const bookingsRes = useApiResource("manager-bookings", fetchManagerBookings);
  const profileRes = useApiResource("manager-profile", fetchManagerProfile);
  const [rejectTarget, setRejectTarget] = useState<ManagerBooking | null>(
    null,
  );

  const bookings = useMemo(() => bookingsRes.data ?? [], [bookingsRes.data]);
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

  if (statsRes.loading && !statsRes.data) {
    return <DashboardLoading label="Loading your overview" />;
  }
  if (statsRes.error && !statsRes.data) {
    return (
      <DashboardError
        message={statsRes.error}
        onRetry={() => void statsRes.refetch()}
      />
    );
  }

  const stats = statsRes.data;
  const monthly = (stats?.monthlyTrend ?? []).filter(
    (m) => m.revenue > 0 || m.bookings > 0,
  );
  const refresh = async () => {
    await Promise.all([statsRes.refetch(), bookingsRes.refetch()]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          profileRes.data?.businessName ?? user?.name ?? "Manager Studio"
        }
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
          value={stats?.totalPackages ?? 0}
          icon={Package}
          hint={`${stats?.visiblePackages ?? 0} visible to customers`}
        />
        <StatCard
          label="Booking Requests"
          value={stats?.bookingRequests ?? 0}
          icon={Inbox}
          hint="Waiting for your response"
        />
        <StatCard
          label="Confirmed Bookings"
          value={stats?.confirmedBookings ?? 0}
          icon={CalendarCheck}
          hint="Confirmed, in preparation, or live"
        />
        <StatCard
          label="Completed Events"
          value={stats?.completedEvents ?? 0}
          icon={CheckCircle2}
        />
        <StatCard
          label="Total Revenue"
          value={formatCurrency(stats?.revenueReceived ?? 0)}
          icon={Wallet}
          hint={`${stats?.successfulTransactions ?? 0} successful payment${stats?.successfulTransactions === 1 ? "" : "s"} received`}
        />
        <StatCard
          label="Events Awaiting Payment"
          value={stats?.awaitingPayment.count ?? 0}
          icon={WalletCards}
          hint={
            stats?.awaitingPayment.count
              ? `${formatCurrency(stats.awaitingPayment.amount)} outstanding`
              : "All completed events settled"
          }
        />
      </div>

      {monthly.length ? (
        <Card className="rounded-3xl border-border/80 bg-card/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base">Revenue by month</CardTitle>
          </CardHeader>
          <CardContent>
            <BarChart
              title="Revenue received by month"
              data={monthly.map((m) => ({
                label: monthLabel(m.month),
                value: m.revenue,
              }))}
              formatValue={(value) => formatCurrency(value)}
            />
          </CardContent>
        </Card>
      ) : null}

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
            {bookingsRes.error && !bookingsRes.data ? (
              <DashboardError
                message={bookingsRes.error}
                onRetry={() => void bookingsRes.refetch()}
              />
            ) : pending.length === 0 ? (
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
                  <CustomerCell booking={booking} />
                  <div className="mt-3">
                    <BookingMeta booking={booking} />
                  </div>
                  <div className="mt-3">
                    <BookingRequestActions
                      booking={booking}
                      onReject={setRejectTarget}
                      onChanged={refresh}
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
                  <BookingMeta booking={booking} />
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
        onChanged={refresh}
      />
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  Flag,
  Package,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart } from "@/components/dashboard/bar-chart";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { EmptyState } from "@/components/dashboard/empty-state";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { useDashboardStore } from "@/lib/dashboard/data-store-provider";
import { formatCurrency, formatDate } from "@/lib/dashboard/format";
import type { DashboardUser } from "@/lib/dashboard/types";
import { PageHeader, UserCell } from "./shared";

function monthBuckets(
  entries: { date: string; value: number }[],
): { label: string; value: number }[] {
  const byMonth = new Map<string, number>();
  for (const entry of entries) {
    const key = entry.date.slice(0, 7);
    byMonth.set(key, (byMonth.get(key) ?? 0) + entry.value);
  }
  return [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([key, value]) => ({
      label: new Date(`${key}-01T00:00:00`).toLocaleDateString("en-GB", {
        month: "short",
        year: "2-digit",
      }),
      value,
    }));
}

export function AdminOverview() {
  const { data, actions } = useDashboardStore();
  const [declineTarget, setDeclineTarget] = useState<DashboardUser | null>(
    null,
  );

  const customers = data.users.filter((u) => u.role === "user");
  const managers = data.users.filter((u) => u.role === "manager");
  const requests = data.users.filter((u) => u.managerRequest);
  const flagged = data.bookings.filter((b) => b.flagged);
  const revenue = data.transactions
    .filter((t) => t.status === "Successful")
    .reduce((sum, t) => sum + t.amount, 0);
  const userById = useMemo(
    () => new Map(data.users.map((u) => [u.id, u])),
    [data.users],
  );
  const packageById = useMemo(
    () => new Map(data.packages.map((p) => [p.id, p])),
    [data.packages],
  );
  const recent = [...data.bookings]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);
  const revenueTrend = monthBuckets(
    data.transactions
      .filter((t) => t.status === "Successful")
      .map((t) => ({ date: t.createdAt, value: t.amount })),
  );
  const bookingTrend = monthBuckets(
    data.bookings.map((b) => ({ date: b.createdAt, value: 1 })),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Overview"
        description="Platform health across customers, managers, packages, and payments."
      />

      <section
        aria-label="Platform statistics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        <StatCard label="Total Registered Customers" value={customers.length} icon={Users} />
        <StatCard label="Catering Managers" value={managers.length} icon={Briefcase} hint={`${requests.length} access request${requests.length === 1 ? "" : "s"} pending`} />
        <StatCard label="Catering Packages" value={data.packages.length} icon={Package} hint={`${data.packages.filter((p) => p.visible).length} visible`} />
        <StatCard label="Bookings" value={data.bookings.length} icon={CalendarCheck} hint={`${data.bookings.filter((b) => b.status === "Pending").length} pending`} />
        <StatCard label="Completed Events" value={data.bookings.filter((b) => b.status === "Completed").length} icon={CheckCircle2} />
        <StatCard label="Revenue Received" value={formatCurrency(revenue)} icon={Wallet} />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card className="min-w-0 rounded-3xl border-border/80 bg-card/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base">Revenue trend</CardTitle>
          </CardHeader>
          <CardContent>
            <BarChart
              title="Revenue received by month"
              data={revenueTrend}
              formatValue={(v) => formatCurrency(v)}
            />
          </CardContent>
        </Card>
        <Card className="min-w-0 rounded-3xl border-border/80 bg-card/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base">Booking trend</CardTitle>
          </CardHeader>
          <CardContent>
            <BarChart title="Bookings created by month" data={bookingTrend} />
          </CardContent>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Card className="min-w-0 rounded-3xl border-border/80 bg-card/90 shadow-xs xl:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle className="text-base">Recent bookings</CardTitle>
            <Link
              href="/dashboard/admin/bookings"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              View all <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {recent.map((booking) => (
              <div
                key={booking.id}
                className="flex min-w-0 flex-wrap items-center gap-3 rounded-2xl border border-border/70 px-3.5 py-3"
              >
                <div className="min-w-0 flex-1">
                  <UserCell user={userById.get(booking.customerId)} />
                </div>
                <div className="min-w-0 text-sm">
                  <p className="truncate font-medium text-foreground">
                    {packageById.get(booking.packageId)?.name ?? booking.ref}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {booking.ref} · {formatDate(booking.eventDate)} ·{" "}
                    {booking.guestCount} guests
                  </p>
                </div>
                <span className="text-sm font-semibold text-foreground tabular-nums">
                  {formatCurrency(booking.totalAmount)}
                </span>
                <StatusBadge status={booking.status} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="min-w-0 rounded-3xl border-border/80 bg-card/90 shadow-xs xl:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Needs attention</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Manager requests ({requests.length})
              </h3>
              {requests.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  No pending manager access requests.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {requests.map((user) => (
                    <li key={user.id} className="min-w-0">
                      <UserCell user={user} />
                      <div className="mt-2 flex gap-2 pl-11">
                        <Button
                          type="button"
                          size="sm"
                          className="rounded-full"
                          onClick={() => {
                            actions.approveManagerRequest(user.id);
                            toast.success(`${user.name} is now a manager`);
                          }}
                        >
                          Approve
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="rounded-full"
                          onClick={() => setDeclineTarget(user)}
                        >
                          Decline
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <Flag aria-hidden="true" className="size-4 text-destructive" />
                Flagged bookings ({flagged.length})
              </h3>
              {flagged.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  No reported or fraudulent bookings.
                </p>
              ) : (
                <>
                  <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                    {flagged.map((booking) => (
                      <li key={booking.id} className="truncate">
                        {booking.ref} ·{" "}
                        {userById.get(booking.customerId)?.name ?? "Customer"} ·{" "}
                        {formatDate(booking.eventDate)}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/dashboard/admin/bookings?filter=flagged"
                    className={`${buttonVariants({ variant: "outline", size: "sm" })} mt-3 rounded-full`}
                  >
                    Review flagged bookings
                  </Link>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </section>

      {data.bookings.length === 0 ? (
        <EmptyState title="No bookings yet" description="Bookings will appear here as customers request catering." />
      ) : null}

      <ConfirmDialog
        open={declineTarget !== null}
        onOpenChange={(open) => !open && setDeclineTarget(null)}
        title="Decline manager request?"
        description={
          declineTarget
            ? `${declineTarget.name} will stay a regular customer and can request again later.`
            : undefined
        }
        confirmLabel="Decline request"
        destructive
        onConfirm={() => {
          if (!declineTarget) return;
          actions.declineManagerRequest(declineTarget.id);
          toast.success(`Declined ${declineTarget.name}'s manager request`);
        }}
      />
    </div>
  );
}

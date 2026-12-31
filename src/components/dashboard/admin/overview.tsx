"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Flag,
  LoaderCircle,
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
import {
  authorizeManager,
  declineManagerRequest,
  fetchAdminAnalytics,
  fetchAdminBookings,
  fetchAdminCustomers,
  fetchManagerRequests,
  useApiResource,
  type AdminUser,
} from "@/lib/dashboard/api-hooks";
import { formatCurrency, formatDate } from "@/lib/dashboard/format";
import {
  DashboardError,
  DashboardLoading,
  PageHeader,
  UserCell,
  monthLabel,
  toastMutationError,
} from "./shared";

export function AdminOverview() {
  const statsRes = useApiResource("admin-analytics", fetchAdminAnalytics);
  const requestsRes = useApiResource("admin-manager-requests", fetchManagerRequests);
  const recentRes = useApiResource("admin-overview-recent", () =>
    fetchAdminBookings({ limit: 5 }),
  );
  const flaggedRes = useApiResource("admin-overview-flagged", () =>
    fetchAdminBookings({ flagged: true, limit: 5 }),
  );
  // Booking payloads don't embed the customer; resolve names from the directory.
  const customersRes = useApiResource("admin-overview-customers", () =>
    fetchAdminCustomers({}),
  );
  const [declineTarget, setDeclineTarget] = useState<AdminUser | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const userById = useMemo(
    () => new Map((customersRes.data?.users ?? []).map((u) => [u.id, u])),
    [customersRes.data],
  );

  if (statsRes.loading && !statsRes.data) {
    return <DashboardLoading label="Loading admin overview" />;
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
  const requests = requestsRes.data ?? [];
  const flagged = flaggedRes.data?.bookings ?? [];
  const recent = recentRes.data?.bookings ?? [];
  const monthly = (stats?.monthlyTrend ?? []).slice(-6);

  const refreshAttention = async () => {
    await Promise.all([statsRes.refetch(), requestsRes.refetch()]);
  };

  async function approve(user: AdminUser) {
    if (approvingId) return;
    setApprovingId(user.id);
    try {
      await authorizeManager(user.email);
      toast.success(`${user.name} is now a manager`);
      await refreshAttention();
    } catch (err) {
      toastMutationError(err, "Could not approve the request. Please retry.");
    } finally {
      setApprovingId(null);
    }
  }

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
        <StatCard label="Total Registered Customers" value={stats?.totalCustomers ?? 0} icon={Users} />
        <StatCard label="Catering Managers" value={stats?.totalManagers ?? 0} icon={Briefcase} hint={`${stats?.pendingManagerRequests ?? requests.length} access request${(stats?.pendingManagerRequests ?? requests.length) === 1 ? "" : "s"} pending`} />
        <StatCard label="Catering Packages" value={stats?.totalPackages ?? 0} icon={Package} hint={`${stats?.visiblePackages ?? 0} visible`} />
        <StatCard label="Bookings" value={stats?.totalBookings ?? 0} icon={CalendarCheck} hint={`${stats?.pendingRequests ?? 0} pending`} />
        <StatCard label="Completed Events" value={stats?.completedEvents ?? 0} icon={CheckCircle2} hint={`${stats?.confirmedBookings ?? 0} confirmed or in progress`} />
        <StatCard label="Revenue Received" value={formatCurrency(stats?.revenueReceived ?? 0)} icon={Wallet} hint={`${stats?.successfulTransactions ?? 0} successful payments`} />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card className="min-w-0 rounded-3xl border-border/80 bg-card/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base">Revenue trend</CardTitle>
          </CardHeader>
          <CardContent>
            {monthly.length === 0 ? (
              <p className="text-sm text-muted-foreground">No payments yet — revenue will chart here by month.</p>
            ) : (
              <BarChart
                title="Revenue received by month"
                data={monthly.map((m) => ({ label: monthLabel(m.month), value: m.revenue }))}
                formatValue={(v) => formatCurrency(v)}
              />
            )}
          </CardContent>
        </Card>
        <Card className="min-w-0 rounded-3xl border-border/80 bg-card/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base">Booking trend</CardTitle>
          </CardHeader>
          <CardContent>
            {monthly.length === 0 ? (
              <p className="text-sm text-muted-foreground">No bookings yet — requests will chart here by month.</p>
            ) : (
              <BarChart
                title="Bookings created by month"
                data={monthly.map((m) => ({ label: monthLabel(m.month), value: m.bookings }))}
              />
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="min-w-0 rounded-3xl border-border/80 bg-card/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base">Bookings by status</CardTitle>
          </CardHeader>
          <CardContent>
            {(stats?.bookingStatusDistribution.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">No bookings yet.</p>
            ) : (
              <BarChart
                title="Bookings by status"
                data={(stats?.bookingStatusDistribution ?? []).map((s) => ({
                  label: s.status,
                  value: s.count,
                }))}
              />
            )}
          </CardContent>
        </Card>
        <Card className="min-w-0 rounded-3xl border-border/80 bg-card/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base">Bookings per manager</CardTitle>
          </CardHeader>
          <CardContent>
            {(stats?.bookingsPerManager.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">No manager bookings yet.</p>
            ) : (
              <BarChart
                title="Bookings per manager"
                data={(stats?.bookingsPerManager ?? []).map((m) => ({
                  label: m.managerName ?? m.managerEmail ?? "Manager",
                  value: m.bookings,
                }))}
              />
            )}
          </CardContent>
        </Card>
        <Card className="min-w-0 rounded-3xl border-border/80 bg-card/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base">Popular packages</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(stats?.popularPackages.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">No package bookings yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {(stats?.popularPackages ?? []).map((pkg) => (
                  <li key={pkg.packageId} className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-medium text-foreground">
                      {pkg.packageName ?? "Catering package"}
                    </span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">
                      {pkg.bookings} booking{pkg.bookings === 1 ? "" : "s"} ·{" "}
                      {formatCurrency(pkg.revenueBooked)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="flex items-start gap-2 rounded-2xl border border-border/80 bg-accent/50 px-4 py-3 text-sm text-accent-foreground">
              <Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>
                Awaiting payment:{" "}
                <span className="font-semibold tabular-nums">
                  {stats?.awaitingPayment.count ?? 0} completed event
                  {(stats?.awaitingPayment.count ?? 0) === 1 ? "" : "s"} ·{" "}
                  {formatCurrency(stats?.awaitingPayment.amount ?? 0)}
                </span>
              </span>
            </p>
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
            {recentRes.loading && !recentRes.data ? (
              <p className="text-sm text-muted-foreground">Loading recent bookings…</p>
            ) : recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">No bookings yet.</p>
            ) : (
              recent.map((booking) => (
                <div
                  key={booking.id}
                  className="flex min-w-0 flex-wrap items-center gap-3 rounded-2xl border border-border/70 px-3.5 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <UserCell user={userById.get(booking.customerId)} />
                  </div>
                  <div className="min-w-0 text-sm">
                    <p className="truncate font-medium text-foreground">
                      {booking.packageName}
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
              ))
            )}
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
              {requestsRes.loading && !requestsRes.data ? (
                <p className="mt-2 text-sm text-muted-foreground">Loading requests…</p>
              ) : requests.length === 0 ? (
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
                          disabled={approvingId !== null}
                          onClick={() => void approve(user)}
                        >
                          {approvingId === user.id ? (
                            <LoaderCircle aria-hidden="true" className="animate-spin" />
                          ) : null}
                          Approve
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="rounded-full"
                          disabled={approvingId !== null}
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
                Flagged bookings ({stats?.flaggedBookings ?? flagged.length})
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

      {(stats?.totalBookings ?? 0) === 0 ? (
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
          const target = declineTarget;
          void (async () => {
            try {
              await declineManagerRequest(target.id);
              toast.success(`Declined ${target.name}'s manager request`);
              await refreshAttention();
            } catch (err) {
              toastMutationError(err, "Could not decline the request. Please retry.");
            }
          })();
        }}
      />
    </div>
  );
}

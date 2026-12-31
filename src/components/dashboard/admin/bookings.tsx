"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarCheck, Eye, Flag, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { EmptyState } from "@/components/dashboard/empty-state";
import { EventStepper } from "@/components/dashboard/event-stepper";
import { StatusBadge } from "@/components/dashboard/status-badge";
import {
  adminCancelBooking,
  fetchAdminAnalytics,
  fetchAdminBookings,
  fetchAdminCustomers,
  fetchAdminManagers,
  resolveBookingReport,
  useApiResource,
  type AdminBooking,
} from "@/lib/dashboard/api-hooks";
import { formatCurrency, formatDate } from "@/lib/dashboard/format";
import type { BookingStatus } from "@/lib/dashboard/types";
import {
  DashboardError,
  DashboardLoading,
  DetailRow,
  FilterSelect,
  PageHeader,
  SearchField,
  UserCell,
  inputCls,
  labelCls,
  tableWrapCls,
  toastMutationError,
  useDebouncedValue,
} from "./shared";

const STATUSES: BookingStatus[] = [
  "Pending",
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
  "Cancelled",
  "Rejected",
];

export function AdminBookings() {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState(
    searchParams.get("filter") === "flagged" ? "flagged" : "all",
  );
  const [query, setQuery] = useState("");
  const [managerId, setManagerId] = useState("all");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const debouncedQuery = useDebouncedValue(query);
  const bookingsRes = useApiResource(
    `admin-bookings-${tab}-${managerId}-${status}-${from}-${to}-${debouncedQuery.trim()}`,
    () =>
      fetchAdminBookings({
        search: debouncedQuery,
        manager: managerId === "all" ? undefined : managerId,
        status: status === "all" ? undefined : status,
        flagged: tab === "flagged",
        from: from || undefined,
        // Server compares eventDate <= to; include the whole end day.
        to: to ? `${to}T23:59:59` : undefined,
      }),
  );
  const statsRes = useApiResource("admin-analytics", fetchAdminAnalytics);
  const managersRes = useApiResource("admin-managers", () => fetchAdminManagers());
  // Booking payloads don't embed the customer; resolve names from the directory.
  const customersRes = useApiResource("admin-overview-customers", () =>
    fetchAdminCustomers({}),
  );
  const [detail, setDetail] = useState<AdminBooking | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AdminBooking | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const bookings = useMemo(
    () => bookingsRes.data?.bookings ?? [],
    [bookingsRes.data],
  );
  const managers = useMemo(() => managersRes.data ?? [], [managersRes.data]);
  const userById = useMemo(
    () =>
      new Map(
        [...(customersRes.data?.users ?? []), ...managers].map((u) => [u.id, u]),
      ),
    [customersRes.data, managers],
  );

  const liveDetail = detail
    ? (bookings.find((b) => b.id === detail.id) ?? detail)
    : null;

  async function run(key: string, fn: () => Promise<void>, fallback: string) {
    if (busy) return;
    setBusy(key);
    try {
      await fn();
    } catch (err) {
      toastMutationError(err, fallback);
    } finally {
      setBusy(null);
    }
  }

  const refresh = async () => {
    await Promise.all([bookingsRes.refetch(), statsRes.refetch()]);
  };

  if (bookingsRes.loading && !bookingsRes.data) {
    return <DashboardLoading label="Loading all bookings" />;
  }
  if (bookingsRes.error && !bookingsRes.data) {
    return (
      <DashboardError
        message={bookingsRes.error}
        onRetry={() => void bookingsRes.refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Bookings"
        description="Search, filter, and moderate every booking — including reported and fraudulent requests."
      />

      <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
        <TabsList className="rounded-full">
          <TabsTrigger value="all" className="rounded-full">
            All bookings ({statsRes.data?.totalBookings ?? bookingsRes.data?.total ?? 0})
          </TabsTrigger>
          <TabsTrigger value="flagged" className="rounded-full">
            <Flag aria-hidden="true" className="size-3.5" />
            Reported / Fraudulent ({statsRes.data?.flaggedBookings ?? 0})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <SearchField label="Search bookings by customer" placeholder="Search customer or ref…" value={query} onChange={setQuery} className="xl:col-span-2" />
        <FilterSelect
          label="Filter by manager"
          value={managerId}
          onChange={setManagerId}
          options={[
            { value: "all", label: "All managers" },
            ...managers.map((m) => ({ value: m.id, label: m.businessName ?? m.name })),
          ]}
        />
        <FilterSelect
          label="Filter by status"
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "All statuses" },
            ...STATUSES.map((s) => ({ value: s, label: s })),
          ]}
        />
        <div className="grid grid-cols-2 gap-2">
          <label className="block min-w-0">
            <span className="sr-only">Event date from</span>
            <input type="date" aria-label="Event date from" value={from} onChange={(e) => setFrom(e.target.value)} className={inputCls} />
          </label>
          <label className="block min-w-0">
            <span className="sr-only">Event date to</span>
            <input type="date" aria-label="Event date to" value={to} onChange={(e) => setTo(e.target.value)} className={inputCls} />
          </label>
        </div>
      </div>

      {bookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={tab === "flagged" ? "No flagged bookings" : "No bookings match"}
          description="Adjust the search or filters to see more bookings."
        />
      ) : (
        <div className={tableWrapCls}>
          <Table className="min-w-[720px] [&_tr>*:nth-child(3)]:max-xl:hidden [&_tr>*:nth-child(6)]:max-xl:hidden">
            <TableHeader>
              <TableRow>
                <TableHead>Ref</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Manager</TableHead>
                <TableHead>Package</TableHead>
                <TableHead>Event date</TableHead>
                <TableHead className="text-right">Guests</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.map((booking) => (
                <TableRow key={booking.id}>
                  <TableCell className="font-medium tabular-nums">{booking.ref}</TableCell>
                  <TableCell><UserCell user={userById.get(booking.customerId)} /></TableCell>
                  <TableCell className="text-sm">
                    {booking.manager?.businessName ??
                      booking.manager?.name ??
                      userById.get(booking.managerId)?.businessName ??
                      userById.get(booking.managerId)?.name ??
                      "—"}
                  </TableCell>
                  <TableCell className="max-w-44 truncate text-sm">
                    {booking.packageName}
                  </TableCell>
                  <TableCell>{formatDate(booking.eventDate)}</TableCell>
                  <TableCell className="text-right tabular-nums">{booking.guestCount}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatCurrency(booking.totalAmount)}</TableCell>
                  <TableCell>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={booking.status} />
                      {booking.flagged ? <StatusBadge status="Flagged" /> : null}
                    </span>
                  </TableCell>
                  <TableCell><StatusBadge status={booking.paymentStatus} /></TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      <Button type="button" size="sm" variant="outline" className="rounded-full" onClick={() => setDetail(booking)}>
                        <Eye aria-hidden="true" /> Inspect
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {(bookingsRes.data?.total ?? 0) > bookings.length ? (
        <p className="text-sm text-muted-foreground">
          Showing {bookings.length} of {bookingsRes.data?.total} bookings — filter to narrow the list.
        </p>
      ) : null}

      <Dialog open={liveDetail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-h-[88vh] overflow-y-auto rounded-3xl sm:max-w-lg">
          {liveDetail ? (
            <>
              <DialogHeader>
                <DialogTitle>Booking {liveDetail.ref}</DialogTitle>
                <DialogDescription>
                  {liveDetail.packageName} ·{" "}
                  {formatDate(liveDetail.eventDate)}
                  {liveDetail.eventTime ? ` at ${liveDetail.eventTime}` : ""}
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-wrap gap-1.5">
                <StatusBadge status={liveDetail.status} />
                <StatusBadge status={liveDetail.paymentStatus} />
                {liveDetail.flagged ? <StatusBadge status="Flagged" /> : null}
              </div>
              <EventStepper status={liveDetail.status} />
              <dl className="divide-y divide-border/70">
                <DetailRow label="Customer">{userById.get(liveDetail.customerId)?.name ?? "—"}</DetailRow>
                <DetailRow label="Manager">
                  {liveDetail.manager?.businessName ??
                    liveDetail.manager?.name ??
                    userById.get(liveDetail.managerId)?.businessName ??
                    userById.get(liveDetail.managerId)?.name ??
                    "—"}
                </DetailRow>
                <DetailRow label="Venue">{liveDetail.venue}</DetailRow>
                <DetailRow label="Guests">{liveDetail.guestCount}</DetailRow>
                <DetailRow label="Fixed total">{formatCurrency(liveDetail.totalAmount)}</DetailRow>
                {liveDetail.notes ? <DetailRow label="Notes">{liveDetail.notes}</DetailRow> : null}
                {liveDetail.rejectionNote ? (
                  <DetailRow label="Rejection note">{liveDetail.rejectionNote}</DetailRow>
                ) : null}
              </dl>
              {liveDetail.reportNote ? (
                <div className="rounded-2xl border border-destructive/30 bg-destructive/8 px-3.5 py-3 text-sm">
                  <p className="font-semibold text-destructive">Report note</p>
                  <p className="mt-1 text-foreground">{liveDetail.reportNote}</p>
                </div>
              ) : null}
              <div className="flex flex-wrap gap-2">
                {liveDetail.flagged ? (
                  <Button
                    type="button"
                    size="sm"
                    className="rounded-full"
                    disabled={busy !== null}
                    onClick={() =>
                      void run(
                        `resolve-${liveDetail.id}`,
                        async () => {
                          const updated = await resolveBookingReport(liveDetail.id);
                          setDetail(updated);
                          toast.success(`Report resolved for ${liveDetail.ref}`);
                          await refresh();
                        },
                        "Could not resolve the report. Please retry.",
                      )
                    }
                  >
                    {busy === `resolve-${liveDetail.id}` ? (
                      <LoaderCircle aria-hidden="true" className="animate-spin" />
                    ) : null}
                    Resolve issue
                  </Button>
                ) : null}
                {liveDetail.status !== "Cancelled" &&
                liveDetail.status !== "Completed" &&
                liveDetail.paymentStatus !== "Paid" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    className="rounded-full"
                    disabled={busy !== null}
                    onClick={() => setCancelTarget(liveDetail)}
                  >
                    Cancel booking
                  </Button>
                ) : null}
              </div>
              <p className={labelCls + " sr-only"}>Booking moderation actions</p>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={cancelTarget !== null}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        title="Cancel this booking?"
        description={
          cancelTarget
            ? `${cancelTarget.ref} will be cancelled immediately. Use this to suspend fraudulent bookings.`
            : undefined
        }
        confirmLabel="Cancel booking"
        destructive
        onConfirm={() => {
          if (!cancelTarget) return;
          const target = cancelTarget;
          void run(
            `cancel-${target.id}`,
            async () => {
              await adminCancelBooking(target.id);
              toast.success(`Booking ${target.ref} cancelled`);
              setDetail(null);
              await refresh();
            },
            "Could not cancel the booking. Please retry.",
          );
        }}
      />
    </div>
  );
}

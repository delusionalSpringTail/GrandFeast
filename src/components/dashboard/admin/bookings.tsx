"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarCheck, Eye, Flag } from "lucide-react";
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
import { useDashboardStore } from "@/lib/dashboard/data-store-provider";
import { formatCurrency, formatDate } from "@/lib/dashboard/format";
import type { Booking, BookingStatus } from "@/lib/dashboard/types";
import {
  DetailRow,
  FilterSelect,
  PageHeader,
  SearchField,
  UserCell,
  inputCls,
  labelCls,
  tableWrapCls,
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
  const { data, actions } = useDashboardStore();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState(
    searchParams.get("filter") === "flagged" ? "flagged" : "all",
  );
  const [query, setQuery] = useState("");
  const [managerId, setManagerId] = useState("all");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [detail, setDetail] = useState<Booking | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);

  const managers = data.users.filter((u) => u.role === "manager");
  const userById = useMemo(() => new Map(data.users.map((u) => [u.id, u])), [data.users]);
  const packageById = useMemo(
    () => new Map(data.packages.map((p) => [p.id, p])),
    [data.packages],
  );
  const flaggedCount = data.bookings.filter((b) => b.flagged).length;

  const filtered = data.bookings.filter((booking) => {
    const customer = userById.get(booking.customerId);
    const q = query.trim().toLowerCase();
    return (
      (tab === "all" || booking.flagged) &&
      (!q ||
        customer?.name.toLowerCase().includes(q) ||
        customer?.email.toLowerCase().includes(q) ||
        booking.ref.toLowerCase().includes(q)) &&
      (managerId === "all" || booking.managerId === managerId) &&
      (status === "all" || booking.status === status) &&
      (!from || booking.eventDate >= from) &&
      (!to || booking.eventDate <= to)
    );
  });

  const liveDetail = detail
    ? (data.bookings.find((b) => b.id === detail.id) ?? null)
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Bookings"
        description="Search, filter, and moderate every booking — including reported and fraudulent requests."
      />

      <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
        <TabsList className="rounded-full">
          <TabsTrigger value="all" className="rounded-full">
            All bookings ({data.bookings.length})
          </TabsTrigger>
          <TabsTrigger value="flagged" className="rounded-full">
            <Flag aria-hidden="true" className="size-3.5" />
            Reported / Fraudulent ({flaggedCount})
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

      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={tab === "flagged" ? "No flagged bookings" : "No bookings match"}
          description="Adjust the search or filters to see more bookings."
        />
      ) : (
        <div className={tableWrapCls}>
          <Table className="min-w-[980px]">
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
              {filtered.map((booking) => (
                <TableRow key={booking.id}>
                  <TableCell className="font-medium tabular-nums">{booking.ref}</TableCell>
                  <TableCell><UserCell user={userById.get(booking.customerId)} /></TableCell>
                  <TableCell className="text-sm">
                    {userById.get(booking.managerId)?.businessName ??
                      userById.get(booking.managerId)?.name ??
                      "—"}
                  </TableCell>
                  <TableCell className="max-w-44 truncate text-sm">
                    {packageById.get(booking.packageId)?.name ?? "—"}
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

      <Dialog open={liveDetail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-h-[88vh] overflow-y-auto rounded-3xl sm:max-w-lg">
          {liveDetail ? (
            <>
              <DialogHeader>
                <DialogTitle>Booking {liveDetail.ref}</DialogTitle>
                <DialogDescription>
                  {packageById.get(liveDetail.packageId)?.name ?? "Catering package"} ·{" "}
                  {formatDate(liveDetail.eventDate)} at {liveDetail.eventTime}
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
                  {userById.get(liveDetail.managerId)?.businessName ??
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
                  <>
                    <Button
                      type="button"
                      size="sm"
                      className="rounded-full"
                      onClick={() => {
                        actions.resolveReport(liveDetail.id);
                        toast.success(`Report resolved for ${liveDetail.ref}`);
                      }}
                    >
                      Resolve issue
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="rounded-full"
                      onClick={() => {
                        actions.unflagBooking(liveDetail.id);
                        toast.success(`${liveDetail.ref} unflagged`);
                      }}
                    >
                      Unflag
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="rounded-full"
                    onClick={() => {
                      actions.flagBooking(liveDetail.id, "Flagged by admin for review.");
                      toast.success(`${liveDetail.ref} flagged for review`);
                    }}
                  >
                    <Flag aria-hidden="true" /> Flag booking
                  </Button>
                )}
                {liveDetail.status !== "Cancelled" && liveDetail.status !== "Completed" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    className="rounded-full"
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
          actions.updateBookingStatus(cancelTarget.id, "Cancelled");
          toast.success(`Booking ${cancelTarget.ref} cancelled`);
          setDetail(null);
        }}
      />
    </div>
  );
}

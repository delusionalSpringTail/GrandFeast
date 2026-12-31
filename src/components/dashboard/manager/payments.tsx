"use client";

import { useMemo, useState } from "react";
import {
  Clock3,
  LoaderCircle,
  ReceiptText,
  Wallet,
  WalletCards,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/dashboard/empty-state";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
} from "@/lib/dashboard/format";
import {
  fetchManagerBookings,
  fetchManagerPayment,
  fetchManagerPayments,
  useApiResource,
  type ManagerTransaction,
} from "@/lib/dashboard/api-hooks";
import { DetailRow, PageHeader, tableWrapCls } from "../admin/shared";
import {
  CustomerCell,
  DashboardError,
  DashboardLoading,
} from "./shared";

export function ManagerPayments() {
  const paymentsRes = useApiResource("manager-payments", fetchManagerPayments);
  const bookingsRes = useApiResource("manager-bookings", fetchManagerBookings);
  const transactions = useMemo(
    () => paymentsRes.data ?? [],
    [paymentsRes.data],
  );
  const bookings = bookingsRes.data ?? [];
  const [selected, setSelected] = useState<ManagerTransaction | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Open with the list row, then refresh from the detail endpoint.
  async function openDetail(txn: ManagerTransaction) {
    setSelected(txn);
    setDetailLoading(true);
    try {
      setSelected(await fetchManagerPayment(txn.id));
    } catch {
      // Keep the list data if the detail fetch fails.
    } finally {
      setDetailLoading(false);
    }
  }

  const sorted = useMemo(
    () =>
      [...transactions].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [transactions],
  );
  const received = transactions
    .filter((t) => t.status === "Successful")
    .reduce((sum, t) => sum + t.amount, 0);
  const pendingTxns = transactions.filter((t) => t.status === "Pending");
  const awaiting = bookings.filter(
    (b) => b.status === "Completed" && b.paymentStatus !== "Paid",
  );

  const selectedBooking = selected
    ? bookings.find((b) => b.id === selected.bookingId)
    : undefined;

  if (paymentsRes.loading && !paymentsRes.data) {
    return <DashboardLoading label="Loading your payments" />;
  }
  if (paymentsRes.error && !paymentsRes.data) {
    return (
      <DashboardError
        message={paymentsRes.error}
        onRetry={() => void paymentsRes.refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments & Revenue"
        description="What you've received, what's pending, and which completed events are still awaiting payment."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Received Revenue"
          value={formatCurrency(received)}
          icon={Wallet}
          hint="Successful payments"
        />
        <StatCard
          label="Pending Payments"
          value={formatCurrency(
            pendingTxns.reduce((sum, t) => sum + t.amount, 0),
          )}
          icon={Clock3}
          hint={`${pendingTxns.length} transaction${pendingTxns.length === 1 ? "" : "s"} processing`}
        />
        <StatCard
          label="Completed — Awaiting Payment"
          value={formatCurrency(
            awaiting.reduce((sum, b) => sum + b.totalAmount, 0),
          )}
          icon={WalletCards}
          hint={`${awaiting.length} completed event${awaiting.length === 1 ? "" : "s"} unpaid`}
        />
      </div>

      {awaiting.length ? (
        <section aria-label="Completed events awaiting payment">
          <h2 className="mb-3 text-base font-semibold text-foreground">
            Completed — awaiting payment
          </h2>
          <div className={tableWrapCls}>
            <table className="w-full min-w-[540px] text-sm">
              <thead>
                <tr className="border-b border-border/70 text-left text-xs tracking-wide text-muted-foreground uppercase">
                  <th className="px-5 py-3 font-semibold">Booking</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Event date</th>
                  <th className="px-5 py-3 text-right font-semibold">
                    Amount due
                  </th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {awaiting.map((booking) => (
                  <tr
                    key={booking.id}
                    className="border-b border-border/50 last:border-0"
                  >
                    <td className="px-5 py-3.5">
                      <span className="font-medium text-foreground">
                        {booking.packageName}
                      </span>
                      <span className="block text-xs text-muted-foreground tabular-nums">
                        {booking.ref}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <CustomerCell booking={booking} />
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-muted-foreground">
                      {formatDate(booking.eventDate)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-foreground tabular-nums">
                      {formatCurrency(booking.totalAmount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status="Awaiting Payment" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <section aria-label="Payment records">
        <h2 className="mb-3 text-base font-semibold text-foreground">
          Payment records
        </h2>
        {sorted.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No payments yet"
            description="Once a customer pays for a completed event, the transaction will appear here."
          />
        ) : (
          <div className={tableWrapCls}>
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="border-b border-border/70 text-left text-xs tracking-wide text-muted-foreground uppercase">
                  <th className="px-5 py-3 font-semibold">Transaction</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Method</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 text-right font-semibold">
                    Amount
                  </th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((txn) => (
                  <tr
                    key={txn.id}
                    className="cursor-pointer border-b border-border/50 transition-colors last:border-0 hover:bg-muted/50"
                    onClick={() => void openDetail(txn)}
                  >
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        className="font-medium text-primary tabular-nums hover:underline"
                        onClick={(e) => {
                          e.stopPropagation();
                          void openDetail(txn);
                        }}
                        aria-label={`View transaction ${txn.ref} details`}
                      >
                        {txn.ref}
                      </button>
                      <span className="block text-xs text-muted-foreground tabular-nums">
                        {txn.bookingRef ??
                          bookings.find((b) => b.id === txn.bookingId)?.ref ??
                          "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      {(() => {
                        const b = bookings.find(
                          (x) => x.id === txn.bookingId,
                        );
                        return b ? (
                          <CustomerCell booking={b} />
                        ) : (
                          <span className="text-muted-foreground">
                            Customer
                            {txn.customerId
                              ? ` …${txn.customerId.slice(-6)}`
                              : ""}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {txn.method}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-muted-foreground">
                      {formatDateTime(txn.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-foreground tabular-nums">
                      {formatCurrency(txn.amount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={txn.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Transaction {selected?.ref}</DialogTitle>
            <DialogDescription>
              Payment record for booking{" "}
              {selected?.bookingRef ?? selectedBooking?.ref ?? "—"}.
              {detailLoading ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="ml-2 inline size-4 animate-spin"
                />
              ) : null}
            </DialogDescription>
          </DialogHeader>
          {selected ? (
            <dl className="divide-y divide-border/60">
              <DetailRow label="Status">
                <StatusBadge status={selected.status} />
              </DetailRow>
              <DetailRow label="Customer">
                {selectedBooking?.customer?.name ??
                  (selected.customerId
                    ? `Customer …${selected.customerId.slice(-6)}`
                    : "Customer")}
              </DetailRow>
              <DetailRow label="Package">
                {selectedBooking?.packageName ?? "—"}
              </DetailRow>
              {selectedBooking?.pricePerGuest ? (
                <DetailRow label="Breakdown">
                  <span className="tabular-nums">
                    {formatCurrency(selectedBooking.pricePerGuest)} ×{" "}
                    {selectedBooking.guestCount} guests
                  </span>
                </DetailRow>
              ) : null}
              <DetailRow label="Amount">
                <span className="tabular-nums">
                  {formatCurrency(selected.amount)}
                </span>
              </DetailRow>
              <DetailRow label="Method">{selected.method}</DetailRow>
              <DetailRow label="Timestamp">
                {formatDateTime(selected.createdAt)}
              </DetailRow>
              {selectedBooking ? (
                <DetailRow label="Event">
                  {formatDate(selectedBooking.eventDate)} ·{" "}
                  {selectedBooking.eventTime}
                </DetailRow>
              ) : null}
            </dl>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={() => setSelected(null)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

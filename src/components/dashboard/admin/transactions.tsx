"use client";

import { useMemo, useState } from "react";
import { ArrowDownCircle, Clock, RotateCcw, Wallet, XCircle } from "lucide-react";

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
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import {
  fetchAdminBookings,
  fetchAdminCustomers,
  fetchAdminManagers,
  fetchAdminTransactions,
  useApiResource,
} from "@/lib/dashboard/api-hooks";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/dashboard/format";
import type { TransactionStatus } from "@/lib/dashboard/types";
import {
  DashboardError,
  DashboardLoading,
  PageHeader,
  UserCell,
  tableWrapCls,
} from "./shared";

const FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "All" },
  { value: "Successful", label: "Successful" },
  { value: "Pending", label: "Pending" },
  { value: "Failed", label: "Failed" },
  { value: "Refunded", label: "Refunded" },
  { value: "awaiting", label: "Completed — Awaiting Payment" },
];

export function AdminTransactions() {
  const txnsRes = useApiResource("admin-transactions", () =>
    fetchAdminTransactions(),
  );
  const awaitingRes = useApiResource("admin-awaiting-payment", () =>
    fetchAdminBookings({ status: "Completed", paymentStatus: "Awaiting Payment" }),
  );
  // Transaction payloads carry ids only; resolve names from the directory.
  const customersRes = useApiResource("admin-overview-customers", () =>
    fetchAdminCustomers({}),
  );
  const managersRes = useApiResource("admin-managers", () => fetchAdminManagers());
  const [filter, setFilter] = useState("all");

  const transactions = useMemo(() => txnsRes.data ?? [], [txnsRes.data]);
  const awaiting = useMemo(
    () => awaitingRes.data?.bookings ?? [],
    [awaitingRes.data],
  );
  const userById = useMemo(
    () =>
      new Map(
        [
          ...(customersRes.data?.users ?? []),
          ...(managersRes.data ?? []),
        ].map((u) => [u.id, u]),
      ),
    [customersRes.data, managersRes.data],
  );

  const sumBy = (status: TransactionStatus) =>
    transactions
      .filter((t) => t.status === status)
      .reduce((sum, t) => sum + t.amount, 0);
  const countBy = (status: TransactionStatus) =>
    transactions.filter((t) => t.status === status).length;

  const filtered =
    filter === "all"
      ? transactions
      : transactions.filter((t) => t.status === filter);

  if (txnsRes.loading && !txnsRes.data) {
    return <DashboardLoading label="Loading transactions" />;
  }
  if (txnsRes.error && !txnsRes.data) {
    return (
      <DashboardError
        message={txnsRes.error}
        onRetry={() => void txnsRes.refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        description="Revenue across every payment status, plus completed events still awaiting settlement."
      />

      <section aria-label="Revenue summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue Received" value={formatCurrency(sumBy("Successful"))} icon={Wallet} hint={`${countBy("Successful")} successful payments`} />
        <StatCard label="Pending" value={formatCurrency(sumBy("Pending"))} icon={Clock} hint={`${countBy("Pending")} awaiting confirmation`} />
        <StatCard label="Refunded" value={formatCurrency(sumBy("Refunded"))} icon={RotateCcw} hint={`${countBy("Refunded")} refunds`} />
        <StatCard label="Failed" value={formatCurrency(sumBy("Failed"))} icon={XCircle} hint={`${countBy("Failed")} failed attempts`} />
      </section>

      <Tabs value={filter} onValueChange={(v) => setFilter(String(v))}>
        <TabsList className="h-auto flex-wrap rounded-full">
          {FILTERS.map((item) => (
            <TabsTrigger key={item.value} value={item.value} className="rounded-full">
              {item.label}
              {item.value === "awaiting"
                ? ` (${awaitingRes.data?.total ?? awaiting.length})`
                : ""}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {filter === "awaiting" ? (
        awaitingRes.loading && !awaitingRes.data ? (
          <p className="text-sm text-muted-foreground">Loading awaiting payments…</p>
        ) : awaiting.length === 0 ? (
          <EmptyState icon={ArrowDownCircle} title="Nothing awaiting payment" description="Every completed event has been settled." />
        ) : (
          <div className={tableWrapCls}>
            <Table className="min-w-[620px] [&_tr>*:nth-child(3)]:max-xl:hidden">
              <TableHeader>
                <TableRow>
                  <TableHead>Booking</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Manager</TableHead>
                  <TableHead>Event date</TableHead>
                  <TableHead className="text-right">Amount due</TableHead>
                  <TableHead>Payment</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {awaiting.map((booking) => (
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
                    <TableCell>{formatDate(booking.eventDate)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{formatCurrency(booking.totalAmount)}</TableCell>
                    <TableCell><StatusBadge status={booking.paymentStatus} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )
      ) : filtered.length === 0 ? (
        <EmptyState icon={Wallet} title="No transactions" description="No payments match this status filter." />
      ) : (
        <div className={tableWrapCls}>
          <Table className="min-w-[680px] [&_tr>*:nth-child(4)]:max-xl:hidden [&_tr>*:nth-child(6)]:max-xl:hidden">
            <TableHeader>
              <TableRow>
                <TableHead>Transaction</TableHead>
                <TableHead>Booking</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Manager</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((txn) => (
                <TableRow key={txn.id}>
                  <TableCell className="font-medium tabular-nums">{txn.ref}</TableCell>
                  <TableCell className="tabular-nums">{txn.bookingRef ?? "—"}</TableCell>
                  <TableCell><UserCell user={userById.get(txn.customerId)} /></TableCell>
                  <TableCell className="text-sm">
                    {userById.get(txn.managerId)?.businessName ??
                      userById.get(txn.managerId)?.name ??
                      "—"}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatCurrency(txn.amount)}</TableCell>
                  <TableCell className="text-sm">{txn.method}</TableCell>
                  <TableCell className="text-sm whitespace-nowrap">
                    {txn.createdAt ? formatDateTime(txn.createdAt) : "—"}
                  </TableCell>
                  <TableCell><StatusBadge status={txn.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

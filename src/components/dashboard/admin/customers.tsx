"use client";

import { useMemo, useState } from "react";
import { Eye, Users } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { EmptyState } from "@/components/dashboard/empty-state";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { useSession } from "@/lib/auth-client";
import {
  fetchAdminCustomers,
  fetchAdminTransactions,
  fetchCustomerDetail,
  setUserBlocked,
  setUserRole,
  useApiResource,
  type AdminUser,
} from "@/lib/dashboard/api-hooks";
import { formatCurrency, formatDate } from "@/lib/dashboard/format";
import type { UserRole } from "@/lib/dashboard/types";
import {
  DashboardError,
  DashboardLoading,
  DetailRow,
  FilterSelect,
  PageHeader,
  SearchField,
  UserCell,
  labelCls,
  tableWrapCls,
  toastMutationError,
  useDebouncedValue,
} from "./shared";

const ROLE_OPTIONS = [
  { value: "user", label: "Customer" },
  { value: "manager", label: "Manager" },
  { value: "admin", label: "Admin" },
];

export function AdminCustomers() {
  const { data: session } = useSession();
  const selfId = session?.user?.id;
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const debouncedQuery = useDebouncedValue(query);
  const customersRes = useApiResource(
    `admin-customers-${roleFilter}-${debouncedQuery.trim()}`,
    () =>
      fetchAdminCustomers({
        search: debouncedQuery,
        role: roleFilter === "all" ? undefined : roleFilter,
      }),
  );
  // Customer list carries bookingCount but no total paid; derive from payments.
  const txnsRes = useApiResource("admin-transactions", () =>
    fetchAdminTransactions(),
  );
  const [detailId, setDetailId] = useState<string | null>(null);
  const detailRes = useApiResource(
    detailId ? `admin-customer-detail-${detailId}` : "admin-customer-detail-none",
    () => (detailId ? fetchCustomerDetail(detailId) : Promise.resolve(null)),
  );
  const [roleChange, setRoleChange] = useState<{
    user: AdminUser;
    role: UserRole;
  } | null>(null);
  const [blockTarget, setBlockTarget] = useState<AdminUser | null>(null);
  const [busy, setBusy] = useState(false);

  const users = useMemo(
    () => customersRes.data?.users ?? [],
    [customersRes.data],
  );
  const paidByCustomer = useMemo(() => {
    const map = new Map<string, number>();
    for (const txn of txnsRes.data ?? []) {
      if (txn.status !== "Successful") continue;
      map.set(txn.customerId, (map.get(txn.customerId) ?? 0) + txn.amount);
    }
    return map;
  }, [txnsRes.data]);

  async function run(fn: () => Promise<void>, fallback: string) {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      toastMutationError(err, fallback);
    } finally {
      setBusy(false);
    }
  }

  if (customersRes.loading && !customersRes.data) {
    return <DashboardLoading label="Loading customers" />;
  }
  if (customersRes.error && !customersRes.data) {
    return (
      <DashboardError
        message={customersRes.error}
        onRetry={() => void customersRes.refetch()}
      />
    );
  }

  const detail = detailRes.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Search accounts, review booking history, and manage roles and access."
      />
      <div className="flex flex-wrap gap-3">
        <SearchField
          label="Search customers by name or email"
          placeholder="Search by name or email…"
          value={query}
          onChange={setQuery}
          className="w-full max-w-md"
        />
        <FilterSelect
          label="Filter by role"
          value={roleFilter}
          onChange={setRoleFilter}
          className="w-44"
          options={[
            { value: "all", label: "All roles" },
            ...ROLE_OPTIONS,
          ]}
        />
      </div>

      {users.length === 0 ? (
        <EmptyState icon={Users} title="No customers found" description="Try a different name, email, or role filter." />
      ) : (
        <div className={tableWrapCls}>
          <Table className="min-w-[680px] [&_tr>*:nth-child(2)]:max-xl:hidden [&_tr>*:nth-child(3)]:max-xl:hidden [&_tr>*:nth-child(7)]:max-xl:hidden">
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Bookings</TableHead>
                <TableHead className="text-right">Total paid</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Manager request</TableHead>
                <TableHead>Blocked</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => {
                const isSelf = user.id === selfId;
                return (
                  <TableRow key={user.id}>
                    <TableCell><UserCell user={user} /></TableCell>
                    <TableCell className="tabular-nums">{user.phone ?? "—"}</TableCell>
                    <TableCell>{user.joinedAt ? formatDate(user.joinedAt) : "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{user.bookingCount ?? 0}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatCurrency(paidByCustomer.get(user.id) ?? 0)}
                    </TableCell>
                    <TableCell>
                      {isSelf ? (
                        <span className="text-sm font-medium text-foreground" title="Your account — role locked to prevent self-demotion">
                          Admin
                        </span>
                      ) : (
                        <FilterSelect
                          label={`Role for ${user.name}`}
                          value={user.role}
                          options={ROLE_OPTIONS}
                          className="w-32"
                          onChange={(role) => {
                            if (role !== user.role) {
                              setRoleChange({ user, role: role as UserRole });
                            }
                          }}
                        />
                      )}
                    </TableCell>
                    <TableCell>
                      {user.managerRequest ? (
                        <StatusBadge status="Pending" />
                      ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="flex items-center gap-2">
                        <Switch
                          aria-label={`${user.isBlocked ? "Unblock" : "Block"} ${user.name}`}
                          checked={user.isBlocked}
                          disabled={isSelf || busy}
                          onCheckedChange={() => setBlockTarget(user)}
                        />
                        {user.isBlocked ? <StatusBadge status="Blocked" /> : null}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end">
                        <Button type="button" size="sm" variant="outline" className="rounded-full" onClick={() => setDetailId(user.id)}>
                          <Eye aria-hidden="true" /> View
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      {(customersRes.data?.total ?? 0) > users.length ? (
        <p className="text-sm text-muted-foreground">
          Showing {users.length} of {customersRes.data?.total} accounts — search to narrow the list.
        </p>
      ) : null}

      <Dialog open={detailId !== null} onOpenChange={(open) => !open && setDetailId(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto rounded-3xl sm:max-w-md">
          {detailRes.loading && !detail ? (
            <p className="text-sm text-muted-foreground">Loading customer…</p>
          ) : detailRes.error && !detail ? (
            <p className="text-sm text-destructive">{detailRes.error}</p>
          ) : detail ? (
            <>
              <DialogHeader>
                <DialogTitle>{detail.customer.name}</DialogTitle>
                <DialogDescription>{detail.customer.email}</DialogDescription>
              </DialogHeader>
              <dl className="divide-y divide-border/70">
                <DetailRow label="Phone">{detail.customer.phone ?? "—"}</DetailRow>
                <DetailRow label="Joined">
                  {detail.customer.joinedAt ? formatDate(detail.customer.joinedAt) : "—"}
                </DetailRow>
                <DetailRow label="Role">{detail.customer.role}</DetailRow>
                <DetailRow label="Bookings">{detail.bookings.length}</DetailRow>
                <DetailRow label="Total paid">
                  {formatCurrency(paidByCustomer.get(detail.customer.id) ?? 0)}
                </DetailRow>
                <DetailRow label="Manager request">
                  {detail.customer.managerRequest ? <StatusBadge status="Pending" /> : "None"}
                </DetailRow>
                <DetailRow label="Access">
                  <StatusBadge status={detail.customer.isBlocked ? "Blocked" : "Active"} />
                </DetailRow>
                {detail.customer.businessName ? (
                  <DetailRow label="Business">{detail.customer.businessName}</DetailRow>
                ) : null}
              </dl>
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Booking history ({detail.bookings.length})
                </h3>
                {detail.bookings.length === 0 ? (
                  <p className="mt-1.5 text-sm text-muted-foreground">No bookings yet.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {detail.bookings.map((booking) => (
                      <li key={booking.id} className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 px-3.5 py-2.5 text-sm">
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-foreground">
                            {booking.packageName}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {booking.ref} · {formatDate(booking.eventDate)} ·{" "}
                            {formatCurrency(booking.totalAmount)}
                          </span>
                        </span>
                        <StatusBadge status={booking.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={roleChange !== null}
        onOpenChange={(open) => !open && setRoleChange(null)}
        title="Change user role?"
        description={
          roleChange
            ? `${roleChange.user.name} will move from ${roleChange.user.role} to ${roleChange.role}. Their dashboard workspace changes immediately.`
            : undefined
        }
        confirmLabel="Change role"
        onConfirm={() => {
          if (!roleChange) return;
          const { user, role } = roleChange;
          void run(async () => {
            await setUserRole(user.id, role);
            toast.success(`${user.name} is now ${role}`);
            await customersRes.refetch();
          }, "Could not change the role. Please retry.");
        }}
      />
      <ConfirmDialog
        open={blockTarget !== null}
        onOpenChange={(open) => !open && setBlockTarget(null)}
        title={blockTarget?.isBlocked ? "Unblock this account?" : "Block this account?"}
        description={
          blockTarget
            ? blockTarget.isBlocked
              ? `${blockTarget.name} will be able to sign in again.`
              : `${blockTarget.name} will be signed out and unable to sign in until unblocked.`
            : undefined
        }
        confirmLabel={blockTarget?.isBlocked ? "Unblock" : "Block account"}
        destructive={!blockTarget?.isBlocked}
        onConfirm={() => {
          if (!blockTarget) return;
          const target = blockTarget;
          void run(async () => {
            await setUserBlocked(target.id, !target.isBlocked);
            toast.success(
              target.isBlocked
                ? `${target.name} unblocked`
                : `${target.name} blocked`,
            );
            await customersRes.refetch();
          }, "Could not update the account. Please retry.");
        }}
      />
      <p className={labelCls + " sr-only"}>Role changes require confirmation.</p>
    </div>
  );
}

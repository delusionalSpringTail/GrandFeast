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
import { useDashboardStore } from "@/lib/dashboard/data-store-provider";
import { formatCurrency, formatDate } from "@/lib/dashboard/format";
import type { DashboardUser, UserRole } from "@/lib/dashboard/types";
import {
  DetailRow,
  FilterSelect,
  PageHeader,
  SearchField,
  UserCell,
  labelCls,
  tableWrapCls,
} from "./shared";

const ROLE_OPTIONS = [
  { value: "user", label: "Customer" },
  { value: "manager", label: "Manager" },
  { value: "admin", label: "Admin" },
];

/** Seeded platform admin — role/block locked to prevent self-demotion. */
const PROTECTED_ADMIN_ID = "usr-admin";

export function AdminCustomers() {
  const { data, actions } = useDashboardStore();
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState<DashboardUser | null>(null);
  const [roleChange, setRoleChange] = useState<{
    user: DashboardUser;
    role: UserRole;
  } | null>(null);
  const [blockTarget, setBlockTarget] = useState<DashboardUser | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data.users;
    return data.users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
    );
  }, [data.users, query]);

  const bookingCount = (userId: string) =>
    data.bookings.filter((b) => b.customerId === userId).length;
  const totalPaid = (userId: string) =>
    data.transactions
      .filter((t) => t.customerId === userId && t.status === "Successful")
      .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Search accounts, review booking history, and manage roles and access."
      />
      <SearchField
        label="Search customers by name or email"
        placeholder="Search by name or email…"
        value={query}
        onChange={setQuery}
        className="max-w-md"
      />

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="No customers found" description="Try a different name or email search." />
      ) : (
        <div className={tableWrapCls}>
          <Table className="min-w-[920px]">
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
              {filtered.map((user) => {
                const protectedAdmin = user.id === PROTECTED_ADMIN_ID;
                return (
                  <TableRow key={user.id}>
                    <TableCell><UserCell user={user} /></TableCell>
                    <TableCell className="tabular-nums">{user.phone ?? "—"}</TableCell>
                    <TableCell>{formatDate(user.joinedAt)}</TableCell>
                    <TableCell className="text-right tabular-nums">{bookingCount(user.id)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{formatCurrency(totalPaid(user.id))}</TableCell>
                    <TableCell>
                      {protectedAdmin ? (
                        <span className="text-sm font-medium text-foreground" title="Admin account — role locked to prevent self-demotion">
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
                          disabled={protectedAdmin}
                          onCheckedChange={() => setBlockTarget(user)}
                        />
                        {user.isBlocked ? <StatusBadge status="Blocked" /> : null}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end">
                        <Button type="button" size="sm" variant="outline" className="rounded-full" onClick={() => setDetail(user)}>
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

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="rounded-3xl sm:max-w-md">
          {detail ? (
            <>
              <DialogHeader>
                <DialogTitle>{detail.name}</DialogTitle>
                <DialogDescription>{detail.email}</DialogDescription>
              </DialogHeader>
              <dl className="divide-y divide-border/70">
                <DetailRow label="Phone">{detail.phone ?? "—"}</DetailRow>
                <DetailRow label="Joined">{formatDate(detail.joinedAt)}</DetailRow>
                <DetailRow label="Role">{detail.role}</DetailRow>
                <DetailRow label="Bookings">{bookingCount(detail.id)}</DetailRow>
                <DetailRow label="Total paid">{formatCurrency(totalPaid(detail.id))}</DetailRow>
                <DetailRow label="Manager request">
                  {detail.managerRequest ? <StatusBadge status="Pending" /> : "None"}
                </DetailRow>
                <DetailRow label="Access">
                  <StatusBadge status={detail.isBlocked ? "Blocked" : "Active"} />
                </DetailRow>
                {detail.businessName ? (
                  <DetailRow label="Business">{detail.businessName}</DetailRow>
                ) : null}
              </dl>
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
          actions.setUserRole(roleChange.user.id, roleChange.role);
          toast.success(`${roleChange.user.name} is now ${roleChange.role}`);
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
          actions.setUserBlocked(blockTarget.id, !blockTarget.isBlocked);
          toast.success(
            blockTarget.isBlocked
              ? `${blockTarget.name} unblocked`
              : `${blockTarget.name} blocked`,
          );
        }}
      />
      <p className={labelCls + " sr-only"}>Role changes require confirmation.</p>
    </div>
  );
}

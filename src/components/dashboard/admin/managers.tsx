"use client";

import { useMemo, useState } from "react";
import { Briefcase, Eye, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { EmptyState } from "@/components/dashboard/empty-state";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { useDashboardStore } from "@/lib/dashboard/data-store-provider";
import { formatCurrency, formatDate } from "@/lib/dashboard/format";
import type { DashboardUser } from "@/lib/dashboard/types";
import { DetailRow, PageHeader, UserCell, inputCls, labelCls, tableWrapCls } from "./shared";

export function AdminManagers() {
  const { data, actions } = useDashboardStore();
  const [detail, setDetail] = useState<DashboardUser | null>(null);
  const [blockTarget, setBlockTarget] = useState<DashboardUser | null>(null);
  const [declineTarget, setDeclineTarget] = useState<DashboardUser | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [email, setEmail] = useState("");

  const managers = data.users.filter((u) => u.role === "manager");
  const requests = data.users.filter((u) => u.managerRequest);
  const packageById = useMemo(
    () => new Map(data.packages.map((p) => [p.id, p])),
    [data.packages],
  );

  const statsFor = (managerId: string) => ({
    packages: data.packages.filter((p) => p.managerId === managerId),
    bookings: data.bookings.filter((b) => b.managerId === managerId),
    revenue: data.transactions
      .filter((t) => t.managerId === managerId && t.status === "Successful")
      .reduce((sum, t) => sum + t.amount, 0),
  });

  function authorizeByEmail() {
    const target = data.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase(),
    );
    if (!target) {
      // TODO(real-db): send an invite email instead of requiring an account.
      toast.error("No account with that email — ask them to register first");
      return;
    }
    if (target.role === "manager") {
      toast.info(`${target.name} is already a manager`);
      return;
    }
    actions.setUserRole(target.id, "manager");
    if (target.managerRequest) actions.declineManagerRequest(target.id);
    toast.success(`${target.name} authorized as a catering manager`);
    setEmail("");
    setAddOpen(false);
  }

  const detailStats = detail ? statsFor(detail.id) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Catering Managers"
        description="Authorize managers, review access requests, and inspect their packages and bookings."
        action={
          <Button type="button" className="rounded-full" onClick={() => setAddOpen(true)}>
            <Plus aria-hidden="true" /> Add manager
          </Button>
        }
      />

      <Tabs defaultValue="managers">
        <TabsList className="rounded-full">
          <TabsTrigger value="managers" className="rounded-full">
            Managers ({managers.length})
          </TabsTrigger>
          <TabsTrigger value="requests" className="rounded-full">
            Access Requests ({requests.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="managers" className="mt-4">
          {managers.length === 0 ? (
            <EmptyState icon={Briefcase} title="No managers yet" description="Approve an access request or authorize a manager by email." />
          ) : (
            <div className={tableWrapCls}>
              <Table className="min-w-[820px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Manager</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead className="text-right">Packages</TableHead>
                    <TableHead className="text-right">Bookings</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {managers.map((manager) => {
                    const stats = statsFor(manager.id);
                    return (
                      <TableRow key={manager.id}>
                        <TableCell>
                          <UserCell user={manager} sub={manager.businessName ?? manager.email} />
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          <span className="block">{manager.email}</span>
                          <span className="block tabular-nums">{manager.businessPhone ?? manager.phone ?? "—"}</span>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{stats.packages.length}</TableCell>
                        <TableCell className="text-right tabular-nums">{stats.bookings.length}</TableCell>
                        <TableCell className="text-right font-medium tabular-nums">{formatCurrency(stats.revenue)}</TableCell>
                        <TableCell>
                          <StatusBadge status={manager.isBlocked ? "Blocked" : "Active"} />
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-2">
                            <Button type="button" size="sm" variant="outline" className="rounded-full" onClick={() => setDetail(manager)}>
                              <Eye aria-hidden="true" /> View
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant={manager.isBlocked ? "default" : "destructive"}
                              className="rounded-full"
                              onClick={() => setBlockTarget(manager)}
                            >
                              {manager.isBlocked ? "Activate" : "Deactivate"}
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
        </TabsContent>

        <TabsContent value="requests" className="mt-4">
          {requests.length === 0 ? (
            <EmptyState icon={Briefcase} title="No pending requests" description="Customers who request manager access will appear here." />
          ) : (
            <div className={tableWrapCls}>
              <Table className="min-w-[640px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell><UserCell user={user} /></TableCell>
                      <TableCell className="tabular-nums">{user.phone ?? "—"}</TableCell>
                      <TableCell>{formatDate(user.joinedAt)}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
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
                          <Button type="button" size="sm" variant="outline" className="rounded-full" onClick={() => setDeclineTarget(user)}>
                            Decline
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Authorize a manager</DialogTitle>
            <DialogDescription>
              Enter the email of an existing GrandFeast account to promote it to catering manager.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              authorizeByEmail();
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label htmlFor="manager-email" className={labelCls}>Email address</label>
              <input
                id="manager-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="manager@example.com"
                className={inputCls}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" className="rounded-full" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="rounded-full">Authorize manager</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto rounded-3xl sm:max-w-lg">
          {detail && detailStats ? (
            <>
              <DialogHeader>
                <DialogTitle>{detail.businessName ?? detail.name}</DialogTitle>
                <DialogDescription>{detail.name} · {detail.email}</DialogDescription>
              </DialogHeader>
              <dl className="divide-y divide-border/70">
                <DetailRow label="Status"><StatusBadge status={detail.isBlocked ? "Blocked" : "Active"} /></DetailRow>
                <DetailRow label="Phone">{detail.businessPhone ?? detail.phone ?? "—"}</DetailRow>
                <DetailRow label="Revenue received">{formatCurrency(detailStats.revenue)}</DetailRow>
              </dl>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Packages ({detailStats.packages.length})</h3>
                {detailStats.packages.length === 0 ? (
                  <p className="mt-1.5 text-sm text-muted-foreground">No packages yet.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {detailStats.packages.map((pkg) => (
                      <li key={pkg.id} className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 px-3.5 py-2.5 text-sm">
                        <span className="min-w-0 truncate font-medium text-foreground">{pkg.name}</span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="tabular-nums text-muted-foreground">{formatCurrency(pkg.pricePerGuest)}/guest</span>
                          <StatusBadge status={pkg.visible ? "Visible" : "Hidden"} />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Bookings ({detailStats.bookings.length})</h3>
                {detailStats.bookings.length === 0 ? (
                  <p className="mt-1.5 text-sm text-muted-foreground">No bookings yet.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {detailStats.bookings.map((booking) => (
                      <li key={booking.id} className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 px-3.5 py-2.5 text-sm">
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-foreground">
                            {packageById.get(booking.packageId)?.name ?? booking.ref}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {booking.ref} · {formatDate(booking.eventDate)}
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
        open={blockTarget !== null}
        onOpenChange={(open) => !open && setBlockTarget(null)}
        title={blockTarget?.isBlocked ? "Activate this manager?" : "Deactivate this manager?"}
        description={
          blockTarget
            ? blockTarget.isBlocked
              ? `${blockTarget.name} will be able to sign in and manage bookings again.`
              : `${blockTarget.name} will be blocked from signing in until reactivated.`
            : undefined
        }
        confirmLabel={blockTarget?.isBlocked ? "Activate" : "Deactivate"}
        destructive={!blockTarget?.isBlocked}
        onConfirm={() => {
          if (!blockTarget) return;
          actions.setUserBlocked(blockTarget.id, !blockTarget.isBlocked);
          toast.success(
            blockTarget.isBlocked
              ? `${blockTarget.name} activated`
              : `${blockTarget.name} deactivated`,
          );
        }}
      />
      <ConfirmDialog
        open={declineTarget !== null}
        onOpenChange={(open) => !open && setDeclineTarget(null)}
        title="Decline manager request?"
        description={declineTarget ? `${declineTarget.name} will stay a regular customer.` : undefined}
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

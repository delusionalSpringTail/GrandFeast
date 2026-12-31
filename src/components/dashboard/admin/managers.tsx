"use client";

import { useMemo, useState } from "react";
import { Briefcase, Eye, LoaderCircle, Plus } from "lucide-react";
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
import {
  authorizeManager,
  declineManagerRequest,
  fetchAdminManagers,
  fetchAdminTransactions,
  fetchManagerDetail,
  fetchManagerRequests,
  setManagerActive,
  useApiResource,
  type AdminUser,
} from "@/lib/dashboard/api-hooks";
import { formatCurrency, formatDate } from "@/lib/dashboard/format";
import {
  DashboardError,
  DashboardLoading,
  DetailRow,
  PageHeader,
  UserCell,
  inputCls,
  labelCls,
  tableWrapCls,
  toastMutationError,
} from "./shared";

export function AdminManagers() {
  const managersRes = useApiResource("admin-managers", () => fetchAdminManagers());
  const requestsRes = useApiResource("admin-manager-requests", fetchManagerRequests);
  // Manager list carries package/booking counts but no revenue; derive it
  // from successful transactions.
  const txnsRes = useApiResource("admin-transactions", () =>
    fetchAdminTransactions(),
  );
  const [detailId, setDetailId] = useState<string | null>(null);
  const detailRes = useApiResource(
    detailId ? `admin-manager-detail-${detailId}` : "admin-manager-detail-none",
    () =>
      detailId
        ? fetchManagerDetail(detailId)
        : Promise.resolve(null),
  );
  const [activeTarget, setActiveTarget] = useState<AdminUser | null>(null);
  const [declineTarget, setDeclineTarget] = useState<AdminUser | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const managers = useMemo(() => managersRes.data ?? [], [managersRes.data]);
  const requests = useMemo(() => requestsRes.data ?? [], [requestsRes.data]);
  const revenueByManager = useMemo(() => {
    const map = new Map<string, number>();
    for (const txn of txnsRes.data ?? []) {
      if (txn.status !== "Successful") continue;
      map.set(txn.managerId, (map.get(txn.managerId) ?? 0) + txn.amount);
    }
    return map;
  }, [txnsRes.data]);

  const refresh = async () => {
    await Promise.all([managersRes.refetch(), requestsRes.refetch()]);
  };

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

  const authorizeByEmail = () =>
    run(
      "authorize",
      async () => {
        const manager = await authorizeManager(email);
        toast.success(`${manager.name} authorized as a catering manager`);
        setEmail("");
        setAddOpen(false);
        await refresh();
      },
      "Could not authorize that manager. Please retry.",
    );

  const approve = (user: AdminUser) =>
    run(
      `approve-${user.id}`,
      async () => {
        await authorizeManager(user.email);
        toast.success(`${user.name} is now a manager`);
        await refresh();
      },
      "Could not approve the request. Please retry.",
    );

  if (managersRes.loading && !managersRes.data) {
    return <DashboardLoading label="Loading catering managers" />;
  }
  if (managersRes.error && !managersRes.data) {
    return (
      <DashboardError
        message={managersRes.error}
        onRetry={() => void managersRes.refetch()}
      />
    );
  }

  const detail = detailRes.data;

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
              <Table className="min-w-[640px] [&_tr>*:nth-child(2)]:max-xl:hidden [&_tr>*:nth-child(5)]:max-xl:hidden">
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
                  {managers.map((manager) => (
                    <TableRow key={manager.id}>
                      <TableCell>
                        <UserCell user={manager} sub={manager.businessName ?? manager.email} />
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        <span className="block">{manager.email}</span>
                        <span className="block tabular-nums">{manager.businessPhone ?? manager.phone ?? "—"}</span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{manager.packageCount ?? 0}</TableCell>
                      <TableCell className="text-right tabular-nums">{manager.bookingCount ?? 0}</TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatCurrency(revenueByManager.get(manager.id) ?? 0)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={manager.isActive ? "Active" : "Deactivated"} />
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <Button type="button" size="sm" variant="outline" className="rounded-full" onClick={() => setDetailId(manager.id)}>
                            <Eye aria-hidden="true" /> View
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={manager.isActive ? "destructive" : "default"}
                            className="rounded-full"
                            onClick={() => setActiveTarget(manager)}
                          >
                            {manager.isActive ? "Deactivate" : "Activate"}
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

        <TabsContent value="requests" className="mt-4">
          {requestsRes.loading && !requestsRes.data ? (
            <p className="text-sm text-muted-foreground">Loading access requests…</p>
          ) : requests.length === 0 ? (
            <EmptyState icon={Briefcase} title="No pending requests" description="Customers who request manager access will appear here." />
          ) : (
            <div className={tableWrapCls}>
              <Table className="min-w-[520px]">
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
                      <TableCell>{user.joinedAt ? formatDate(user.joinedAt) : "—"}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            size="sm"
                            className="rounded-full"
                            disabled={busy !== null}
                            onClick={() => void approve(user)}
                          >
                            {busy === `approve-${user.id}` ? (
                              <LoaderCircle aria-hidden="true" className="animate-spin" />
                            ) : null}
                            Approve
                          </Button>
                          <Button type="button" size="sm" variant="outline" className="rounded-full" disabled={busy !== null} onClick={() => setDeclineTarget(user)}>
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
              void authorizeByEmail();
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
              <Button type="button" variant="outline" className="rounded-full" disabled={busy !== null} onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="rounded-full" disabled={busy !== null}>
                {busy === "authorize" ? (
                  <LoaderCircle aria-hidden="true" className="animate-spin" />
                ) : null}
                Authorize manager
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={detailId !== null} onOpenChange={(open) => !open && setDetailId(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto rounded-3xl sm:max-w-lg">
          {detailRes.loading && !detail ? (
            <p className="text-sm text-muted-foreground">Loading manager…</p>
          ) : detailRes.error && !detail ? (
            <p className="text-sm text-destructive">{detailRes.error}</p>
          ) : detail ? (
            <>
              <DialogHeader>
                <DialogTitle>{detail.manager.businessName ?? detail.manager.name}</DialogTitle>
                <DialogDescription>{detail.manager.name} · {detail.manager.email}</DialogDescription>
              </DialogHeader>
              <dl className="divide-y divide-border/70">
                <DetailRow label="Status"><StatusBadge status={detail.manager.isActive ? "Active" : "Deactivated"} /></DetailRow>
                <DetailRow label="Phone">{detail.manager.businessPhone ?? detail.manager.phone ?? "—"}</DetailRow>
                <DetailRow label="Revenue received">
                  {formatCurrency(revenueByManager.get(detail.manager.id) ?? 0)}
                </DetailRow>
              </dl>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Packages ({detail.packages.length})</h3>
                {detail.packages.length === 0 ? (
                  <p className="mt-1.5 text-sm text-muted-foreground">No packages yet.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {detail.packages.map((pkg) => (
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
                <h3 className="text-sm font-semibold text-foreground">Bookings ({detail.bookings.length})</h3>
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
        open={activeTarget !== null}
        onOpenChange={(open) => !open && setActiveTarget(null)}
        title={activeTarget?.isActive ? "Deactivate this manager?" : "Activate this manager?"}
        description={
          activeTarget
            ? activeTarget.isActive
              ? `${activeTarget.name} will be unable to use the manager dashboard until reactivated.`
              : `${activeTarget.name} will be able to sign in and manage bookings again.`
            : undefined
        }
        confirmLabel={activeTarget?.isActive ? "Deactivate" : "Activate"}
        destructive={activeTarget?.isActive}
        onConfirm={() => {
          if (!activeTarget) return;
          const target = activeTarget;
          void run(
            `active-${target.id}`,
            async () => {
              await setManagerActive(target.id, !target.isActive);
              toast.success(
                target.isActive
                  ? `${target.name} deactivated`
                  : `${target.name} activated`,
              );
              await managersRes.refetch();
            },
            "Could not update the manager. Please retry.",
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
          const target = declineTarget;
          void run(
            `decline-${target.id}`,
            async () => {
              await declineManagerRequest(target.id);
              toast.success(`Declined ${target.name}'s manager request`);
              await refresh();
            },
            "Could not decline the request. Please retry.",
          );
        }}
      />
    </div>
  );
}

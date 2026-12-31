"use client";

import { useMemo, useState } from "react";
import { Eye, LoaderCircle, Package, Pencil, Trash2 } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { EmptyState } from "@/components/dashboard/empty-state";
import { StatusBadge } from "@/components/dashboard/status-badge";
import {
  adminEditPackage,
  adminRemovePackage,
  fetchAdminCategories,
  fetchAdminManagers,
  fetchAdminPackages,
  setPackageVisibility,
  useApiResource,
  type CatalogPackage,
} from "@/lib/dashboard/api-hooks";
import { formatCurrency } from "@/lib/dashboard/format";
import {
  CategoryIcon,
  DashboardError,
  DashboardLoading,
  FilterSelect,
  PageHeader,
  SearchField,
  inputCls,
  labelCls,
  tableWrapCls,
  toastMutationError,
  useDebouncedValue,
} from "./shared";

export function AdminPackages() {
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [managerId, setManagerId] = useState("all");
  const [visibility, setVisibility] = useState("all");
  const debouncedQuery = useDebouncedValue(query);
  // Admin package payloads don't embed manager/category; resolve from lists.
  const packagesRes = useApiResource(
    `admin-packages-${categoryId}-${managerId}-${visibility}-${debouncedQuery.trim()}`,
    () =>
      fetchAdminPackages({
        search: debouncedQuery,
        category: categoryId === "all" ? undefined : categoryId,
        manager: managerId === "all" ? undefined : managerId,
        visibility: visibility === "all" ? undefined : visibility,
      }),
  );
  const categoriesRes = useApiResource("admin-categories", fetchAdminCategories);
  const managersRes = useApiResource("admin-managers", () => fetchAdminManagers());
  const [editing, setEditing] = useState<CatalogPackage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CatalogPackage | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const packages = useMemo(
    () => packagesRes.data?.packages ?? [],
    [packagesRes.data],
  );
  const categories = useMemo(() => categoriesRes.data ?? [], [categoriesRes.data]);
  const managers = useMemo(() => managersRes.data ?? [], [managersRes.data]);
  const managerById = useMemo(
    () => new Map(managers.map((m) => [m.id, m])),
    [managers],
  );
  const categoryById = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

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

  const saveEdit = () => {
    if (!editing) return;
    if (!editing.name.trim()) {
      toast.error("Package name is required");
      return;
    }
    if (editing.pricePerGuest <= 0) {
      toast.error("Price per guest must be greater than zero");
      return;
    }
    if (editing.minGuests < 1 || editing.maxGuests < editing.minGuests) {
      toast.error("Guest range is invalid — max must be at least min");
      return;
    }
    const draft = editing;
    void run(
      "save",
      async () => {
        await adminEditPackage(draft.id, {
          name: draft.name.trim(),
          description: draft.description.trim(),
          categoryId: draft.categoryId,
          pricePerGuest: draft.pricePerGuest,
          minGuests: draft.minGuests,
          maxGuests: draft.maxGuests,
          visible: draft.visible,
        });
        toast.success(`Saved ${draft.name.trim()}`);
        setEditing(null);
        await packagesRes.refetch();
      },
      "Could not save the package. Please retry.",
    );
  };

  const toggleVisibility = (pkg: CatalogPackage) =>
    run(
      `visibility-${pkg.id}`,
      async () => {
        await setPackageVisibility(pkg.id, !pkg.visible);
        toast.success(pkg.visible ? `${pkg.name} hidden` : `${pkg.name} is now visible`);
        await packagesRes.refetch();
      },
      "Could not update visibility. Please retry.",
    );

  if (packagesRes.loading && !packagesRes.data) {
    return <DashboardLoading label="Loading catering packages" />;
  }
  if (packagesRes.error && !packagesRes.data) {
    return (
      <DashboardError
        message={packagesRes.error}
        onRetry={() => void packagesRes.refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Catering Packages"
        description="Every package on the platform — edit details, control visibility, or remove listings."
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SearchField label="Search packages" placeholder="Search packages…" value={query} onChange={setQuery} />
        <FilterSelect
          label="Filter by category"
          value={categoryId}
          onChange={setCategoryId}
          options={[
            { value: "all", label: "All categories" },
            ...categories.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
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
          label="Filter by visibility"
          value={visibility}
          onChange={setVisibility}
          options={[
            { value: "all", label: "All visibility" },
            { value: "visible", label: "Visible" },
            { value: "hidden", label: "Hidden" },
          ]}
        />
      </div>

      {packages.length === 0 ? (
        <EmptyState icon={Package} title="No packages match" description="Adjust the search or filters to see more packages." />
      ) : (
        <div className={tableWrapCls}>
          <Table className="min-w-[680px] [&_tr>*:nth-child(3)]:max-xl:hidden [&_tr>*:nth-child(6)]:max-xl:hidden">
            <TableHeader>
              <TableRow>
                <TableHead>Package</TableHead>
                <TableHead>Manager</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Price / guest</TableHead>
                <TableHead className="text-right">Guests</TableHead>
                <TableHead className="text-right">Menu items</TableHead>
                <TableHead>Visible</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {packages.map((pkg) => {
                const category = categoryById.get(pkg.categoryId);
                const manager = managerById.get(pkg.managerId);
                return (
                  <TableRow key={pkg.id}>
                    <TableCell>
                      <span className="flex min-w-0 items-center gap-3">
                        {pkg.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={pkg.imageUrl} alt="" className="size-10 shrink-0 rounded-xl object-cover" />
                        ) : (
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                            <CategoryIcon icon={category?.icon ?? ""} className="size-5" />
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-foreground">{pkg.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">{pkg.description}</span>
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">{manager?.businessName ?? manager?.name ?? "—"}</TableCell>
                    <TableCell className="text-sm">{category?.name ?? pkg.categoryName ?? "—"}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{formatCurrency(pkg.pricePerGuest)}</TableCell>
                    <TableCell className="text-right tabular-nums">{pkg.minGuests}–{pkg.maxGuests}</TableCell>
                    <TableCell className="text-right tabular-nums">{pkg.menuItems.length}</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-2">
                        <Switch
                          aria-label={`${pkg.visible ? "Hide" : "Show"} ${pkg.name}`}
                          checked={pkg.visible}
                          disabled={busy !== null}
                          onCheckedChange={() => void toggleVisibility(pkg)}
                        />
                        <StatusBadge status={pkg.visible ? "Visible" : "Hidden"} />
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button type="button" size="sm" variant="outline" className="rounded-full" onClick={() => setEditing({ ...pkg })}>
                          <Pencil aria-hidden="true" /> Edit
                        </Button>
                        <Button type="button" size="sm" variant="destructive" className="rounded-full" onClick={() => setDeleteTarget(pkg)}>
                          <Trash2 aria-hidden="true" /> Delete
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
      {(packagesRes.data?.total ?? 0) > packages.length ? (
        <p className="text-sm text-muted-foreground">
          Showing {packages.length} of {packagesRes.data?.total} packages — search or filter to narrow the list.
        </p>
      ) : null}

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[88vh] overflow-y-auto rounded-3xl sm:max-w-lg">
          {editing ? (
            <>
              <DialogHeader>
                <DialogTitle>Edit package</DialogTitle>
                <DialogDescription>
                  Menu items are managed by the catering manager; admins edit listing details here.
                </DialogDescription>
              </DialogHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveEdit();
                }}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <label htmlFor="pkg-name" className={labelCls}>Package name</label>
                  <input id="pkg-name" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className={inputCls} />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="pkg-desc" className={labelCls}>Description</label>
                  <Textarea id="pkg-desc" value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="rounded-xl" />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label htmlFor="pkg-price" className={labelCls}>Price / guest (৳)</label>
                    <input id="pkg-price" type="number" min={1} value={editing.pricePerGuest} onChange={(e) => setEditing({ ...editing, pricePerGuest: Number(e.target.value) })} className={inputCls} />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="pkg-min" className={labelCls}>Min guests</label>
                    <input id="pkg-min" type="number" min={1} value={editing.minGuests} onChange={(e) => setEditing({ ...editing, minGuests: Number(e.target.value) })} className={inputCls} />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="pkg-max" className={labelCls}>Max guests</label>
                    <input id="pkg-max" type="number" min={1} value={editing.maxGuests} onChange={(e) => setEditing({ ...editing, maxGuests: Number(e.target.value) })} className={inputCls} />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <span className={labelCls}>Category</span>
                    <FilterSelect
                      label="Package category"
                      value={editing.categoryId}
                      onChange={(categoryId) => setEditing({ ...editing, categoryId })}
                      options={categories.map((c) => ({ value: c.id, label: c.name }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <span className={labelCls}>Manager</span>
                    <p className="flex h-10 items-center rounded-xl border border-input px-3 text-sm text-muted-foreground">
                      {managerById.get(editing.managerId)?.businessName ??
                        managerById.get(editing.managerId)?.name ??
                        "—"}
                    </p>
                  </div>
                </div>
                <label className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 px-3.5 py-3 text-sm">
                  <span className="flex items-center gap-2 font-medium text-foreground">
                    <Eye aria-hidden="true" className="size-4" /> Visible to customers
                  </span>
                  <Switch
                    aria-label="Package visible to customers"
                    checked={editing.visible}
                    onCheckedChange={(visible) => setEditing({ ...editing, visible })}
                  />
                </label>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Menu items ({editing.menuItems.length}) — read-only
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                    {editing.menuItems.map((item) => (
                      <li key={item.id} className="flex justify-between gap-3">
                        <span className="min-w-0 truncate">{item.name}</span>
                        <span className="shrink-0 text-xs">{item.category}{item.dietaryTag ? ` · ${item.dietaryTag}` : ""}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" className="rounded-full" disabled={busy !== null} onClick={() => setEditing(null)}>Cancel</Button>
                  <Button type="submit" className="rounded-full" disabled={busy !== null}>
                    {busy === "save" ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : null}
                    Save package
                  </Button>
                </DialogFooter>
              </form>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete this package?"
        description={deleteTarget ? `${deleteTarget.name} will be removed from the platform. Existing bookings keep their recorded totals.` : undefined}
        confirmLabel="Delete package"
        destructive
        onConfirm={() => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          void run(
            `delete-${target.id}`,
            async () => {
              const result = await adminRemovePackage(target.id);
              toast.success(
                result.softDeleted
                  ? `${target.name} archived — ${result.bookingCount} booking${result.bookingCount === 1 ? "" : "s"} keep their history`
                  : `Deleted ${target.name}`,
              );
              await packagesRes.refetch();
            },
            "Could not delete the package. Please retry.",
          );
        }}
      />
    </div>
  );
}

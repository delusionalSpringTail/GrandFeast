"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  LoaderCircle,
  Package,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { EmptyState } from "@/components/dashboard/empty-state";
import { StatusBadge } from "@/components/dashboard/status-badge";
import {
  createPackage,
  deletePackage,
  fetchCategories,
  fetchMyPackages,
  updatePackage,
  useApiResource,
  type PackageInput,
} from "@/lib/dashboard/api-hooks";
import { formatCurrency } from "@/lib/dashboard/format";
import type {
  CateringPackage,
  MenuItem,
  MenuItemCategory,
} from "@/lib/dashboard/types";
import {
  CategoryIcon,
  FilterSelect,
  PageHeader,
  SearchField,
  inputCls,
  labelCls,
} from "../admin/shared";
import {
  categoryName,
  DashboardError,
  DashboardLoading,
} from "./shared";

const MENU_CATEGORIES: MenuItemCategory[] = [
  "Starter",
  "Main",
  "Dessert",
  "Drink",
  "Side",
];

interface PackageDraft {
  id?: string;
  name: string;
  description: string;
  categoryId: string;
  pricePerGuest: string;
  minGuests: string;
  maxGuests: string;
  visible: boolean;
  imageUrl: string;
  dietaryTags: string;
  menuItems: MenuItem[];
  rating?: number;
}

function emptyItem(): MenuItem {
  return {
    id: `mi-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: "",
    category: "Main",
    description: "",
    dietaryTag: "",
  };
}

function toDraft(pkg: CateringPackage): PackageDraft {
  return {
    id: pkg.id,
    name: pkg.name,
    description: pkg.description,
    categoryId: pkg.categoryId,
    pricePerGuest: String(pkg.pricePerGuest),
    minGuests: String(pkg.minGuests),
    maxGuests: String(pkg.maxGuests),
    visible: pkg.visible,
    imageUrl: pkg.imageUrl ?? "",
    dietaryTags: pkg.dietaryTags.join(", "),
    menuItems: pkg.menuItems.map((m) => ({ ...m })),
    rating: pkg.rating,
  };
}

export function ManagerPackages() {
  const packagesRes = useApiResource("manager-packages", fetchMyPackages);
  const categoriesRes = useApiResource("categories", fetchCategories);
  const packages = useMemo(() => packagesRes.data ?? [], [packagesRes.data]);
  const categories = categoriesRes.data ?? [];
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [draft, setDraft] = useState<PackageDraft | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<CateringPackage | null>(
    null,
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return packages.filter(
      (p) =>
        (category === "all" || p.categoryId === category) &&
        (!q ||
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)),
    );
  }, [packages, search, category]);

  function openCreate() {
    setErrors([]);
    setDraft({
      name: "",
      description: "",
      categoryId: categories[0]?.id ?? "",
      pricePerGuest: "",
      minGuests: "50",
      maxGuests: "500",
      visible: true,
      imageUrl: "",
      dietaryTags: "",
      menuItems: [emptyItem()],
    });
  }

  function patchDraft(patch: Partial<PackageDraft>) {
    setDraft((d) => (d ? { ...d, ...patch } : d));
  }

  function patchItem(index: number, patch: Partial<MenuItem>) {
    setDraft((d) =>
      d
        ? {
            ...d,
            menuItems: d.menuItems.map((m, i) =>
              i === index ? { ...m, ...patch } : m,
            ),
          }
        : d,
    );
  }

  function moveItem(index: number, delta: -1 | 1) {
    setDraft((d) => {
      if (!d) return d;
      const next = [...d.menuItems];
      const target = index + delta;
      if (target < 0 || target >= next.length) return d;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...d, menuItems: next };
    });
  }

  async function save() {
    if (!draft || saving) return;
    const price = Number(draft.pricePerGuest);
    const min = Number(draft.minGuests);
    const max = Number(draft.maxGuests);
    const items = draft.menuItems.filter((m) => m.name.trim());
    const nextErrors: string[] = [];
    if (!draft.name.trim()) nextErrors.push("Package name is required.");
    if (!draft.categoryId)
      nextErrors.push(
        categories.length
          ? "Choose a category."
          : "No categories exist yet — an admin needs to add one first.",
      );
    if (!Number.isFinite(price) || price <= 0)
      nextErrors.push("Price per guest must be greater than 0.");
    if (!Number.isFinite(min) || min < 1)
      nextErrors.push("Minimum guests must be at least 1.");
    if (!Number.isFinite(max) || max < min)
      nextErrors.push("Maximum guests must be at least the minimum.");
    if (items.length === 0)
      nextErrors.push("Add at least one menu item with a name.");
    setErrors(nextErrors);
    if (nextErrors.length) return;

    const input: PackageInput = {
      categoryId: draft.categoryId,
      name: draft.name.trim(),
      description: draft.description.trim(),
      pricePerGuest: price,
      minGuests: min,
      maxGuests: max,
      visible: draft.visible,
      imageUrl: draft.imageUrl.trim() || null,
      dietaryTags: draft.dietaryTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      menuItems: items.map((m) => ({
        name: m.name.trim(),
        category: m.category,
        description: m.description.trim(),
        ...(m.dietaryTag?.trim()
          ? { dietaryTag: m.dietaryTag.trim() }
          : {}),
      })),
    };
    setSaving(true);
    try {
      if (draft.id) {
        await updatePackage(draft.id, input);
        toast.success("Package updated");
      } else {
        await createPackage(input);
        toast.success("Package created");
      }
      setDraft(null);
      await packagesRes.refetch();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not save the package. Please retry.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleVisibility(pkg: CateringPackage) {
    if (togglingId) return;
    setTogglingId(pkg.id);
    try {
      await updatePackage(pkg.id, { visible: !pkg.visible });
      toast.success(
        pkg.visible
          ? "Package hidden from customers"
          : "Package visible to customers",
      );
      await packagesRes.refetch();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not change visibility. Please retry.",
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    try {
      const result = await deletePackage(target.id);
      toast.success(
        result.softDeleted
          ? `“${target.name}” archived — existing bookings keep their history`
          : "Package deleted",
      );
      await packagesRes.refetch();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not delete the package. Please retry.",
      );
    }
  }

  if (
    (packagesRes.loading && !packagesRes.data) ||
    (categoriesRes.loading && !categoriesRes.data)
  ) {
    return <DashboardLoading label="Loading your packages" />;
  }
  if (packagesRes.error && !packagesRes.data) {
    return (
      <DashboardError
        message={packagesRes.error}
        onRetry={() => void packagesRes.refetch()}
      />
    );
  }
  if (categoriesRes.error && !categoriesRes.data) {
    return (
      <DashboardError
        message={categoriesRes.error}
        onRetry={() => void categoriesRes.refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Catering Packages"
        description="Create and manage your own packages — fixed price per guest, full menu included."
        action={
          <Button type="button" className="rounded-full" onClick={openCreate}>
            <Plus aria-hidden="true" />
            New package
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchField
          value={search}
          onChange={setSearch}
          placeholder="Search your packages…"
          label="Search packages"
          className="flex-1"
        />
        <FilterSelect
          label="Filter by category"
          value={category}
          onChange={setCategory}
          className="sm:w-56"
          options={[
            { value: "all", label: "All categories" },
            ...categories.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No packages found"
          description="Try a different search, or create your first catering package."
          action={
            <Button type="button" className="rounded-full" onClick={openCreate}>
              <Plus aria-hidden="true" />
              New package
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((pkg) => {
            const cat = categories.find((c) => c.id === pkg.categoryId);
            return (
              <Card
                key={pkg.id}
                className="rounded-3xl border-border/80 bg-card/90 shadow-xs"
              >
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                        <CategoryIcon
                          icon={cat?.icon ?? ""}
                          className="size-5"
                        />
                      </span>
                      <div className="min-w-0">
                        <h2 className="truncate font-semibold text-foreground">
                          {pkg.name}
                        </h2>
                        <p className="text-xs text-muted-foreground">
                          {categoryName(categories, pkg.categoryId)}
                                                  </p>
                      </div>
                    </div>
                    <StatusBadge status={pkg.visible ? "Visible" : "Hidden"} />
                  </div>

                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {pkg.description}
                  </p>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    <span className="font-semibold text-foreground tabular-nums">
                      {formatCurrency(pkg.pricePerGuest)}
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        / guest
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-muted-foreground tabular-nums">
                      <Users aria-hidden="true" className="size-4" />
                      {pkg.minGuests}–{pkg.maxGuests} guests
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {pkg.menuItems.length} menu items
                    </span>
                  </div>

                  {pkg.dietaryTags.length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {pkg.dietaryTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                      <Switch
                        checked={pkg.visible}
                        disabled={togglingId === pkg.id}
                        onCheckedChange={() => void toggleVisibility(pkg)}
                        aria-label={`Toggle visibility of ${pkg.name}`}
                      />
                      {pkg.visible ? (
                        <Eye aria-hidden="true" className="size-4" />
                      ) : (
                        <EyeOff aria-hidden="true" className="size-4" />
                      )}
                      Visible
                    </label>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => {
                          setErrors([]);
                          setDraft(toDraft(pkg));
                        }}
                      >
                        <Pencil aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        className="rounded-full"
                        onClick={() => setDeleteTarget(pkg)}
                      >
                        <Trash2 aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={draft !== null}
        onOpenChange={(open) => {
          if (!open) setDraft(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {draft?.id ? "Edit package" : "Create package"}
            </DialogTitle>
            <DialogDescription>
              Fixed price per guest — customers see the total as price ×
              guests, with no negotiation.
            </DialogDescription>
          </DialogHeader>

          {draft ? (
            <div className="space-y-4">
              {errors.length ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                  <ul className="list-inside list-disc space-y-0.5">
                    {errors.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="pkg-name" className={labelCls}>
                    Package name
                  </label>
                  <input
                    id="pkg-name"
                    value={draft.name}
                    onChange={(e) => patchDraft({ name: e.target.value })}
                    placeholder="e.g. Royal Wedding Banquet"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="pkg-desc" className={labelCls}>
                    Description
                  </label>
                  <Textarea
                    id="pkg-desc"
                    value={draft.description}
                    onChange={(e) =>
                      patchDraft({ description: e.target.value })
                    }
                    rows={2}
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <span className={labelCls}>Category</span>
                  <FilterSelect
                    label="Package category"
                    value={draft.categoryId}
                    onChange={(v) => patchDraft({ categoryId: v })}
                    options={categories.map((c) => ({
                      value: c.id,
                      label: c.name,
                    }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="pkg-price" className={labelCls}>
                    Price per guest (৳)
                  </label>
                  <input
                    id="pkg-price"
                    type="number"
                    min={1}
                    inputMode="numeric"
                    value={draft.pricePerGuest}
                    onChange={(e) =>
                      patchDraft({ pricePerGuest: e.target.value })
                    }
                    placeholder="1450"
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="pkg-min" className={labelCls}>
                    Minimum guests
                  </label>
                  <input
                    id="pkg-min"
                    type="number"
                    min={1}
                    inputMode="numeric"
                    value={draft.minGuests}
                    onChange={(e) => patchDraft({ minGuests: e.target.value })}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="pkg-max" className={labelCls}>
                    Maximum guests
                  </label>
                  <input
                    id="pkg-max"
                    type="number"
                    min={1}
                    inputMode="numeric"
                    value={draft.maxGuests}
                    onChange={(e) => patchDraft({ maxGuests: e.target.value })}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="pkg-tags" className={labelCls}>
                    Dietary tags (comma separated)
                  </label>
                  <input
                    id="pkg-tags"
                    value={draft.dietaryTags}
                    onChange={(e) =>
                      patchDraft({ dietaryTags: e.target.value })
                    }
                    placeholder="Halal, Vegetarian option"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="pkg-image" className={labelCls}>
                    Image URL (optional)
                  </label>
                  <input
                    id="pkg-image"
                    type="url"
                    value={draft.imageUrl}
                    onChange={(e) => patchDraft({ imageUrl: e.target.value })}
                    placeholder="https://…"
                    className={inputCls}
                  />
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                <Switch
                  checked={draft.visible}
                  onCheckedChange={(checked) =>
                    patchDraft({ visible: checked })
                  }
                  aria-label="Package visible to customers"
                />
                Visible to customers
              </label>

              <div className="space-y-3 border-t border-border/70 pt-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-foreground">
                    Menu items
                  </h3>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="rounded-full"
                    onClick={() =>
                      patchDraft({
                        menuItems: [...draft.menuItems, emptyItem()],
                      })
                    }
                  >
                    <Plus aria-hidden="true" />
                    Add item
                  </Button>
                </div>

                {draft.menuItems.map((item, index) => (
                  <div
                    key={item.id}
                    className="space-y-3 rounded-2xl border border-border/80 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        Item {index + 1}
                      </span>
                      <div className="flex gap-1">
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="rounded-full"
                          disabled={index === 0}
                          onClick={() => moveItem(index, -1)}
                          aria-label={`Move ${item.name || "item"} up`}
                        >
                          <ArrowUp aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="rounded-full"
                          disabled={index === draft.menuItems.length - 1}
                          onClick={() => moveItem(index, 1)}
                          aria-label={`Move ${item.name || "item"} down`}
                        >
                          <ArrowDown aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="rounded-full text-destructive"
                          onClick={() =>
                            patchDraft({
                              menuItems: draft.menuItems.filter(
                                (_, i) => i !== index,
                              ),
                            })
                          }
                          aria-label={`Remove ${item.name || "item"}`}
                        >
                          <X aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        value={item.name}
                        onChange={(e) =>
                          patchItem(index, { name: e.target.value })
                        }
                        placeholder="Item name, e.g. Mutton Biryani"
                        aria-label={`Menu item ${index + 1} name`}
                        className={inputCls}
                      />
                      <FilterSelect
                        label={`Menu item ${index + 1} category`}
                        value={item.category}
                        onChange={(v) =>
                          patchItem(index, {
                            category: v as MenuItemCategory,
                          })
                        }
                        options={MENU_CATEGORIES.map((c) => ({
                          value: c,
                          label: c,
                        }))}
                      />
                      <input
                        value={item.description}
                        onChange={(e) =>
                          patchItem(index, { description: e.target.value })
                        }
                        placeholder="Description"
                        aria-label={`Menu item ${index + 1} description`}
                        className={inputCls}
                      />
                      <input
                        value={item.dietaryTag ?? ""}
                        onChange={(e) =>
                          patchItem(index, { dietaryTag: e.target.value })
                        }
                        placeholder="Dietary tag (optional), e.g. Halal"
                        aria-label={`Menu item ${index + 1} dietary tag`}
                        className={inputCls}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={() => setDraft(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="rounded-full"
              disabled={saving}
              onClick={() => void save()}
            >
              {saving ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              ) : null}
              {draft?.id ? "Save changes" : "Create package"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={`Delete “${deleteTarget?.name ?? ""}”?`}
        description="This removes the package from your catalogue. If bookings already reference it, the package is archived (soft-deleted) and hidden instead of erased, so existing bookings keep their agreed total and history."
        confirmLabel="Delete package"
        destructive
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}

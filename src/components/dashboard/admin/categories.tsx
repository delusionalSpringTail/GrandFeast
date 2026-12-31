"use client";

import { useState } from "react";
import { LayoutGrid, LoaderCircle, Pencil, Plus, Trash2 } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { EmptyState } from "@/components/dashboard/empty-state";
import {
  createCategory,
  deleteCategory,
  fetchAdminCategories,
  updateCategory,
  useApiResource,
  type AdminCategory,
} from "@/lib/dashboard/api-hooks";
import {
  CATEGORY_ICONS,
  CategoryIcon,
  DashboardError,
  DashboardLoading,
  FilterSelect,
  PageHeader,
  inputCls,
  labelCls,
  toastMutationError,
} from "./shared";

/** Draft with empty id = create; existing id = edit. */
const emptyCategory = (): AdminCategory => ({
  id: "",
  name: "",
  description: "",
  icon: "UtensilsCrossed",
  imageUrl: "",
  packageCount: 0,
});

export function AdminCategories() {
  const categoriesRes = useApiResource("admin-categories", fetchAdminCategories);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null);
  const [busy, setBusy] = useState(false);

  const categories = categoriesRes.data ?? [];

  async function save() {
    if (!editing || busy) return;
    if (!editing.name.trim()) {
      toast.error("Category name is required");
      return;
    }
    const input = {
      name: editing.name.trim(),
      description: editing.description.trim(),
      icon: editing.icon,
      imageUrl: editing.imageUrl?.trim() || null,
    };
    setBusy(true);
    try {
      if (editing.id) {
        await updateCategory(editing.id, input);
        toast.success(`Saved ${input.name}`);
      } else {
        await createCategory(input);
        toast.success(`Created ${input.name}`);
      }
      setEditing(null);
      await categoriesRes.refetch();
    } catch (err) {
      toastMutationError(err, "Could not save the category. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  function requestDelete(category: AdminCategory) {
    if (category.packageCount > 0) {
      toast.error(
        `${category.name} is used by ${category.packageCount} package${category.packageCount === 1 ? "" : "s"} — move or delete those packages first`,
      );
      return;
    }
    setDeleteTarget(category);
  }

  if (categoriesRes.loading && !categoriesRes.data) {
    return <DashboardLoading label="Loading catering categories" />;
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
        title="Catering Categories"
        description="Organize packages into browsable catering collections."
        action={
          <Button type="button" className="rounded-full" onClick={() => setEditing(emptyCategory())}>
            <Plus aria-hidden="true" /> New category
          </Button>
        }
      />

      {categories.length === 0 ? (
        <EmptyState icon={LayoutGrid} title="No categories yet" description="Create your first catering category to organize packages." />
      ) : (
        <section aria-label="Categories" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => (
            <Card key={category.id} className="min-w-0 overflow-hidden rounded-3xl border-border/80 bg-card/90 shadow-xs">
              {category.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={category.imageUrl} alt="" className="h-32 w-full object-cover" />
              ) : null}
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                    <CategoryIcon icon={category.icon} className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold text-foreground">{category.name}</h2>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {category.packageCount} package{category.packageCount === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">{category.description || "No description yet."}</p>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="outline" className="rounded-full" onClick={() => setEditing({ ...category, imageUrl: category.imageUrl ?? "" })}>
                    <Pencil aria-hidden="true" /> Edit
                  </Button>
                  <Button type="button" size="sm" variant="destructive" className="rounded-full" onClick={() => requestDelete(category)}>
                    <Trash2 aria-hidden="true" /> Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[88vh] overflow-y-auto rounded-3xl sm:max-w-md">
          {editing ? (
            <>
              <DialogHeader>
                <DialogTitle>
                  {editing.id ? "Edit category" : "New category"}
                </DialogTitle>
                <DialogDescription>Pick an icon, or add an image URL for a richer card.</DialogDescription>
              </DialogHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void save();
                }}
                className="space-y-4"
              >
                <div className="flex items-center gap-3">
                  {editing.imageUrl?.trim() ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={editing.imageUrl} alt="Category preview" className="size-14 shrink-0 rounded-2xl object-cover" />
                  ) : (
                    <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                      <CategoryIcon icon={editing.icon} className="size-6" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <label htmlFor="cat-name" className={labelCls}>Name</label>
                    <input id="cat-name" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="e.g. Wedding Feast" className={inputCls} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="cat-desc" className={labelCls}>Description</label>
                  <Textarea id="cat-desc" value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} placeholder="What belongs in this collection?" className="rounded-xl" />
                </div>
                <div className="space-y-1.5">
                  <span className={labelCls}>Icon</span>
                  <FilterSelect
                    label="Category icon"
                    value={editing.icon}
                    onChange={(icon) => setEditing({ ...editing, icon })}
                    options={Object.keys(CATEGORY_ICONS).map((icon) => ({ value: icon, label: icon }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="cat-image" className={labelCls}>Image URL (optional)</label>
                  <input id="cat-image" type="url" value={editing.imageUrl ?? ""} onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })} placeholder="https://…" className={inputCls} />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" className="rounded-full" disabled={busy} onClick={() => setEditing(null)}>Cancel</Button>
                  <Button type="submit" className="rounded-full" disabled={busy}>
                    {busy ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : null}
                    Save category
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
        title="Delete this category?"
        description={deleteTarget ? `${deleteTarget.name} has no packages and will be removed.` : undefined}
        confirmLabel="Delete category"
        destructive
        onConfirm={() => {
          if (!deleteTarget || busy) return;
          const target = deleteTarget;
          setBusy(true);
          void (async () => {
            try {
              await deleteCategory(target.id);
              toast.success(`Deleted ${target.name}`);
              await categoriesRes.refetch();
            } catch (err) {
              toastMutationError(err, "Could not delete the category. Please retry.");
            } finally {
              setBusy(false);
            }
          })();
        }}
      />
    </div>
  );
}

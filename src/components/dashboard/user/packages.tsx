"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Leaf, LoaderCircle, SearchX, Star, Users } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/dashboard/empty-state";
import {
  createBooking,
  fetchCatalogPackages,
  fetchCategories,
  fetchPackageDetail,
  useApiResource,
  type CatalogPackage,
} from "@/lib/dashboard/api-hooks";
import { formatCurrency } from "@/lib/dashboard/format";
import { cn } from "@/lib/utils";
import {
  CategoryIcon,
  PageHeader,
  SearchField,
  inputCls,
  labelCls,
} from "../admin/shared";
import {
  DashboardError,
  DashboardLoading,
  FixedPriceNote,
  MenuItemsGrouped,
} from "./shared";

export function UserPackages() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [selected, setSelected] = useState<CatalogPackage | null>(null);

  // Search/category run on the server (GET /api/packages?search&category).
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const categoriesRes = useApiResource("categories", fetchCategories);
  const catalogRes = useApiResource(
    `catalog:${debouncedSearch}:${categoryId}`,
    () =>
      fetchCatalogPackages({
        search: debouncedSearch || undefined,
        category: categoryId === "all" ? undefined : categoryId,
      }),
  );
  const categories = categoriesRes.data ?? [];
  const filtered = catalogRes.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Explore Catering Packages"
        description="Fixed per-guest pricing from GrandFeast managers — no negotiation, no surprises."
      />

      <div className="flex flex-col gap-3">
        <SearchField
          value={search}
          onChange={setSearch}
          placeholder="Search packages, cuisines, or caterers…"
          label="Search packages"
          className="max-w-md"
        />
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter by category"
        >
          <FilterPill
            active={categoryId === "all"}
            onClick={() => setCategoryId("all")}
            label="All categories"
          />
          {categories.map((category) => (
            <FilterPill
              key={category.id}
              active={categoryId === category.id}
              onClick={() => setCategoryId(category.id)}
              label={category.name}
            />
          ))}
        </div>
      </div>

      {catalogRes.loading && !catalogRes.data ? (
        <DashboardLoading label="Loading packages" />
      ) : catalogRes.error && !catalogRes.data ? (
        <DashboardError
          message={catalogRes.error}
          onRetry={() => void catalogRes.refetch()}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No packages match"
          description="Try a different search or category — new packages are added by managers regularly."
          action={
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={() => {
                setSearch("");
                setCategoryId("all");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((pkg) => {
            const manager = pkg.manager;
            const category = categories.find((c) => c.id === pkg.categoryId);
            return (
              <Card
                key={pkg.id}
                className="flex flex-col rounded-3xl border-border/80 bg-card/90 shadow-xs"
              >
                <CardContent className="flex flex-1 flex-col gap-3 p-5">
                  <div className="flex items-start gap-3">
                    {pkg.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={pkg.imageUrl}
                        alt=""
                        className="size-12 shrink-0 rounded-2xl object-cover"
                      />
                    ) : (
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                        <CategoryIcon
                          icon={category?.icon ?? "UtensilsCrossed"}
                          className="size-6"
                        />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-semibold tracking-tight text-foreground">
                        {pkg.name}
                      </h2>
                      <p className="truncate text-xs text-muted-foreground">
                        {manager?.businessName ?? manager?.name ?? "GrandFeast manager"}
                        {" · "}
                        {category?.name ?? pkg.categoryName ?? "Catering"}
                      </p>
                    </div>
                    {pkg.rating ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-foreground tabular-nums">
                        <Star
                          aria-hidden="true"
                          className="size-4 fill-accent text-accent-foreground"
                        />
                        {pkg.rating.toFixed(1)}
                      </span>
                    ) : null}
                  </div>

                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {pkg.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {pkg.dietaryTags.map((tag) => (
                      <Badge
                        key={tag}
                        variant="secondary"
                        className="rounded-full bg-accent text-[11px] font-medium text-accent-foreground"
                      >
                        <Leaf aria-hidden="true" className="size-3" />
                        {tag}
                      </Badge>
                    ))}
                  </div>

                  <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-border/70 pt-3">
                    <div>
                      <p className="text-lg font-semibold tracking-tight text-foreground tabular-nums">
                        {formatCurrency(pkg.pricePerGuest)}
                        <span className="text-xs font-normal text-muted-foreground">
                          {" "}
                          / guest
                        </span>
                      </p>
                      <p className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                        <Users aria-hidden="true" className="size-3.5" />
                        {pkg.minGuests}–{pkg.maxGuests} guests
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      className="rounded-full"
                      onClick={() => setSelected(pkg)}
                    >
                      View &amp; book
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <PackageDetailDialog
        pkg={selected}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}

function FilterPill({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "min-h-9 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
}

function PackageDetailDialog({
  pkg: selectedPkg,
  onClose,
}: {
  pkg: CatalogPackage | null;
  onClose: () => void;
}) {
  const router = useRouter();
  // Refresh the full detail (menu, manager, category) from the API.
  const detailRes = useApiResource(
    selectedPkg ? `package:${selectedPkg.id}` : "package:none",
    () =>
      selectedPkg
        ? fetchPackageDetail(selectedPkg.id)
        : Promise.resolve(null),
  );
  const pkg = detailRes.data ?? selectedPkg;
  const [eventType, setEventType] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("18:00");
  const [venue, setVenue] = useState("");
  const [guestCount, setGuestCount] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const manager = pkg?.manager;
  const guests = Number.parseInt(guestCount, 10);
  const total =
    pkg && Number.isFinite(guests) && guests > 0
      ? pkg.pricePerGuest * guests
      : 0;
  const today = new Date().toISOString().slice(0, 10);

  function reset() {
    setEventType("");
    setEventDate("");
    setEventTime("18:00");
    setVenue("");
    setGuestCount("");
    setNotes("");
    setErrors({});
  }

  async function submit() {
    if (!pkg || submitting) return;
    const next: Record<string, string> = {};
    if (!eventType.trim()) next.eventType = "Tell us the event type.";
    if (!eventDate) next.eventDate = "Choose your event date.";
    else if (eventDate < today)
      next.eventDate = "Event date must be in the future.";
    if (!eventTime) next.eventTime = "Choose a start time.";
    if (!venue.trim()) next.venue = "Tell us where the event will be held.";
    if (!Number.isFinite(guests) || guests <= 0)
      next.guestCount = "Enter your guest count.";
    else if (guests < pkg.minGuests || guests > pkg.maxGuests)
      next.guestCount = `This package serves ${pkg.minGuests}–${pkg.maxGuests} guests.`;
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      // Server computes the fixed total from the stored package price.
      const booking = await createBooking({
        packageId: pkg.id,
        eventDate,
        eventTime: eventTime || undefined,
        venue: venue.trim(),
        eventType: eventType.trim(),
        guestCount: guests,
        notes: notes.trim() || undefined,
      });
      toast.success("Booking request sent — the manager will confirm shortly");
      reset();
      onClose();
      router.push(`/dashboard/user/bookings/${booking.id}`);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not send the booking request. Please retry.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={pkg !== null}
      onOpenChange={(open) => {
        if (!open) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl sm:max-w-2xl">
        {pkg ? (
          <>
            <DialogHeader>
              <DialogTitle>{pkg.name}</DialogTitle>
              <DialogDescription>
                {manager?.businessName ?? manager?.name} ·{" "}
                {pkg.categoryName ?? "Catering"} ·{" "}
                {formatCurrency(pkg.pricePerGuest)} per guest ·{" "}
                {pkg.minGuests}–{pkg.maxGuests} guests
                {pkg.rating ? ` · ★ ${pkg.rating.toFixed(1)}` : ""}
              </DialogDescription>
            </DialogHeader>

            <p className="text-sm text-muted-foreground">{pkg.description}</p>

            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="mb-3 text-sm font-semibold text-foreground">
                  Menu
                </h3>
                <MenuItemsGrouped pkg={pkg} />
                {manager ? (
                  <p className="mt-4 text-xs text-muted-foreground">
                    Catered by {manager.businessName ?? manager.name}
                    {manager.businessAddress
                      ? ` · ${manager.businessAddress}`
                      : ""}
                    {manager.businessPhone ?? manager.phone
                      ? ` · ${manager.businessPhone ?? manager.phone}`
                      : ""}
                  </p>
                ) : null}
              </div>

              <form
                className="space-y-3"
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  void submit();
                }}
              >
                <h3 className="text-sm font-semibold text-foreground">
                  Request booking
                </h3>
                <div className="space-y-1.5">
                  <label htmlFor="bk-event-type" className={labelCls}>
                    Event type
                  </label>
                  <input
                    id="bk-event-type"
                    type="text"
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    placeholder="Wedding, birthday, corporate…"
                    aria-invalid={Boolean(errors.eventType)}
                    className={inputCls}
                  />
                  <FieldError message={errors.eventType} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="bk-date" className={labelCls}>
                      Event date
                    </label>
                    <input
                      id="bk-date"
                      type="date"
                      min={today}
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      aria-invalid={Boolean(errors.eventDate)}
                      className={inputCls}
                    />
                    <FieldError message={errors.eventDate} />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="bk-time" className={labelCls}>
                      Start time
                    </label>
                    <input
                      id="bk-time"
                      type="time"
                      value={eventTime}
                      onChange={(e) => setEventTime(e.target.value)}
                      aria-invalid={Boolean(errors.eventTime)}
                      className={inputCls}
                    />
                    <FieldError message={errors.eventTime} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="bk-venue" className={labelCls}>
                    Venue / address
                  </label>
                  <input
                    id="bk-venue"
                    type="text"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="e.g. Sena Malancha, Dhaka Cantonment"
                    aria-invalid={Boolean(errors.venue)}
                    className={inputCls}
                  />
                  <FieldError message={errors.venue} />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="bk-guests" className={labelCls}>
                    Guest count
                  </label>
                  <input
                    id="bk-guests"
                    type="number"
                    inputMode="numeric"
                    min={pkg.minGuests}
                    max={pkg.maxGuests}
                    value={guestCount}
                    onChange={(e) => setGuestCount(e.target.value)}
                    placeholder={`${pkg.minGuests}–${pkg.maxGuests}`}
                    aria-invalid={Boolean(errors.guestCount)}
                    className={inputCls}
                  />
                  <FieldError message={errors.guestCount} />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="bk-notes" className={labelCls}>
                    Notes (optional)
                  </label>
                  <Textarea
                    id="bk-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Dietary needs, setup requests, surprises…"
                    rows={2}
                    className="rounded-xl"
                  />
                </div>

                <div className="rounded-2xl border border-border/80 bg-muted/40 px-4 py-3 text-sm">
                  <p className="flex items-center justify-between tabular-nums">
                    <span className="text-muted-foreground">
                      {formatCurrency(pkg.pricePerGuest)} ×{" "}
                      {Number.isFinite(guests) && guests > 0 ? guests : "—"}{" "}
                      guests
                    </span>
                    <span className="font-semibold text-foreground">
                      {total > 0 ? formatCurrency(total) : "—"}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Fixed total, read-only. Payment unlocks once your event is
                    completed.
                  </p>
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  className="h-11 w-full rounded-full"
                >
                  {submitting ? (
                    <LoaderCircle aria-hidden="true" className="animate-spin" />
                  ) : null}
                  Send booking request
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  Already booked?{" "}
                  <Link
                    href="/dashboard/user/bookings"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    View my bookings
                  </Link>
                </p>
              </form>
            </div>

            <FixedPriceNote />
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-xs font-medium text-destructive">
      {message}
    </p>
  );
}

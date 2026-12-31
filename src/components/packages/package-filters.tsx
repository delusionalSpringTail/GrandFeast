"use client";

import Link from "next/link";
import { Search, SlidersHorizontal, X } from "lucide-react";

import type { ApiCategory } from "@/lib/api-client";
import { cn } from "@/lib/utils";

export interface PackageFilterValues {
  search?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: string;
}

const inputCls =
  "h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

/** GET form: filters live in the URL, so refresh/share preserves them. */
export function PackageFilters({
  categories,
  values,
}: {
  categories: ApiCategory[];
  values: PackageFilterValues;
}) {
  const hasFilters = Boolean(
    values.search || values.category || values.minPrice || values.maxPrice || values.sort,
  );
  return (
    <div className="space-y-4">
      <form method="get" action="/packages" className="grid gap-3 rounded-3xl border border-border/80 bg-card p-4 sm:p-5 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
        <label className="relative block">
          <span className="sr-only">Search packages by name</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="search" defaultValue={values.search ?? ""} placeholder="Search packages…" className={cn(inputCls, "pl-10")} />
        </label>
        <label className="block">
          <span className="sr-only">Minimum price per guest</span>
          <input name="minPrice" type="number" min={0} defaultValue={values.minPrice ?? ""} placeholder="Min ৳ / guest" className={inputCls} />
        </label>
        <label className="block">
          <span className="sr-only">Maximum price per guest</span>
          <input name="maxPrice" type="number" min={0} defaultValue={values.maxPrice ?? ""} placeholder="Max ৳ / guest" className={inputCls} />
        </label>
        <label className="block">
          <span className="sr-only">Sort packages</span>
          <select name="sort" defaultValue={values.sort ?? "newest"} className={inputCls}>
            <option value="newest">Newest first</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </label>
        {values.category ? <input type="hidden" name="category" value={values.category} /> : null}
        <button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
          <SlidersHorizontal className="size-4" /> Apply
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
        <CategoryPill href={buildHref(values, undefined)} active={!values.category} label="All categories" />
        {categories.map((cat) => (
          <CategoryPill key={cat.id} href={buildHref(values, cat.id)} active={values.category === cat.id} label={cat.name} />
        ))}
        {hasFilters ? (
          <Link href="/packages" className="ml-1 inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm font-medium text-primary transition hover:bg-accent hover:text-accent-foreground">
            <X className="size-4" /> Clear filters
          </Link>
        ) : null}
      </div>
    </div>
  );
}

function buildHref(values: PackageFilterValues, category?: string) {
  const params = new URLSearchParams();
  if (values.search) params.set("search", values.search);
  if (category) params.set("category", category);
  if (values.minPrice) params.set("minPrice", values.minPrice);
  if (values.maxPrice) params.set("maxPrice", values.maxPrice);
  if (values.sort) params.set("sort", values.sort);
  const qs = params.toString();
  return qs ? `/packages?${qs}` : "/packages";
}

function CategoryPill({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "rounded-full border px-4 py-2 text-sm font-medium transition",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground",
      )}
    >
      {label}
    </Link>
  );
}

import Link from "next/link";
import { ChevronLeft, ChevronRight, PackageSearch } from "lucide-react";

import {
  publicApiFetch,
  type ApiCategory,
  type ApiPackage,
} from "@/lib/api-client";
import { PackageCard } from "@/components/packages/package-card";
import { PackageFilters } from "@/components/packages/package-filters";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Catering Packages — GrandFeast",
  description:
    "Browse catering packages with fixed per-guest prices. Search, filter by category and price, and sort — powered by the GrandFeast backend.",
};

type SearchParams = Promise<{
  [key: string]: string | string[] | undefined;
}>;

const one = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

export default async function PackagesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const values = {
    search: one(params.search),
    category: one(params.category),
    minPrice: one(params.minPrice),
    maxPrice: one(params.maxPrice),
    sort: one(params.sort) ?? "newest",
  };
  const page = Math.max(1, Number(one(params.page)) || 1);
  const limit = 9;

  const [packagesRes, categoriesRes] = await Promise.all([
    publicApiFetch<ApiPackage[]>(
      "/api/packages",
      { ...values, page, limit },
      0,
    ),
    publicApiFetch<ApiCategory[]>("/api/categories"),
  ]);

  const packages = packagesRes?.data ?? [];
  const meta = packagesRes?.meta;
  const categories = categoriesRes?.data ?? [];
  const apiDown = packagesRes === null;

  const pageHref = (target: number) => {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries(values)) {
      if (value) qs.set(key, value);
    }
    if (target > 1) qs.set("page", String(target));
    const s = qs.toString();
    return s ? `/packages?${s}` : "/packages";
  };

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">
        Catering services
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
        Packages for every gathering
      </h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Fixed per-guest prices, full menus up front, and payment only after
        your event is completed.
        {meta ? (
          <span className="font-medium text-foreground tabular-nums">
            {" "}
            {meta.total} package{meta.total === 1 ? "" : "s"} available.
          </span>
        ) : null}
      </p>

      <div className="mt-8">
        <PackageFilters categories={categories} values={values} />
      </div>

      {packages.length ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => (
            <PackageCard key={pkg.id} pkg={pkg} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-3xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
          <PackageSearch className="mx-auto size-10 text-primary" />
          <h2 className="mt-4 text-lg font-semibold">
            {apiDown ? "Packages are taking a short break" : "No packages match"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {apiDown
              ? "We couldn't reach the package service just now. Please try again in a moment."
              : "Try a different search, category, or price range."}
          </p>
          {!apiDown ? (
            <Link
              href="/packages"
              className="mt-6 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              Clear filters
            </Link>
          ) : null}
        </div>
      )}

      {meta && meta.totalPages > 1 ? (
        <nav
          aria-label="Packages pagination"
          className="mt-10 flex flex-wrap items-center justify-center gap-2"
        >
          <PageLink href={pageHref(page - 1)} disabled={page <= 1} label="Previous page">
            <ChevronLeft className="size-4" /> Prev
          </PageLink>
          {Array.from({ length: meta.totalPages }).map((_, i) => {
            const target = i + 1;
            return (
              <Link
                key={target}
                href={pageHref(target)}
                aria-current={target === page ? "page" : undefined}
                className={cn(
                  "flex size-10 items-center justify-center rounded-full border text-sm font-medium tabular-nums transition",
                  target === page
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:bg-accent hover:text-accent-foreground",
                )}
              >
                {target}
              </Link>
            );
          })}
          <PageLink
            href={pageHref(page + 1)}
            disabled={page >= meta.totalPages}
            label="Next page"
          >
            Next <ChevronRight className="size-4" />
          </PageLink>
        </nav>
      ) : null}
    </main>
  );
}

function PageLink({
  href,
  disabled,
  label,
  children,
}: {
  href: string;
  disabled: boolean;
  label: string;
  children: React.ReactNode;
}) {
  if (disabled) {
    return (
      <span
        aria-disabled="true"
        className="inline-flex h-10 items-center gap-1 rounded-full border border-border px-4 text-sm text-muted-foreground opacity-50"
      >
        {children}
      </span>
    );
  }
  return (
    <Link
      href={href}
      aria-label={label}
      className="inline-flex h-10 items-center gap-1 rounded-full border border-border bg-card px-4 text-sm font-medium transition hover:bg-accent hover:text-accent-foreground"
    >
      {children}
    </Link>
  );
}

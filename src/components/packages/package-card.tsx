import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Leaf, Users } from "lucide-react";

import type { ApiPackage } from "@/lib/api-client";
import { formatCurrency } from "@/lib/dashboard/format";
import { CategoryIcon } from "@/components/dashboard/admin/shared";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1555244162-803834f70033?q=80&w=1200&auto=format&fit=crop";

/** Equal-height package card shared by Home and the /packages catalog. */
export function PackageCard({ pkg }: { pkg: ApiPackage }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative aspect-[16/10] overflow-hidden bg-accent">
        <Image
          src={pkg.imageUrl || FALLBACK_IMAGE}
          alt={pkg.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        {pkg.category?.name ? (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-background/90 px-3 py-1 text-xs font-medium text-foreground backdrop-blur">
            <CategoryIcon icon={pkg.category.icon ?? ""} className="size-3.5 text-primary" />
            {pkg.category.name}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold tracking-tight">{pkg.name}</h3>
        {pkg.manager?.businessName || pkg.manager?.name ? (
          <p className="mt-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            by {pkg.manager.businessName ?? pkg.manager.name}
          </p>
        ) : null}
        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-muted-foreground">
          {pkg.description ?? "A composed catering menu for your event."}
        </p>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-3.5 text-primary" />
            {pkg.minGuests}–{pkg.maxGuests} guests
          </span>
          {pkg.dietaryTags?.length ? (
            <span className="inline-flex items-center gap-1.5">
              <Leaf className="size-3.5 text-primary" />
              {pkg.dietaryTags.slice(0, 2).join(" · ")}
            </span>
          ) : null}
        </div>
        <div className="mt-5 flex items-end justify-between gap-3 border-t border-border/70 pt-4">
          <p className="tabular-nums">
            <span className="text-xl font-semibold">{formatCurrency(pkg.pricePerGuest)}</span>
            <span className="text-sm text-muted-foreground"> / guest</span>
          </p>
          <Link
            href={`/packages/${pkg.id}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
          >
            View Details
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function PackageCardSkeleton() {
  return (
    <div className="h-full overflow-hidden rounded-3xl border border-border/80 bg-card" aria-hidden="true">
      <div className="aspect-[16/10] animate-pulse bg-accent" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-2/3 animate-pulse rounded bg-accent" />
        <div className="h-4 w-full animate-pulse rounded bg-accent" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-accent" />
      </div>
    </div>
  );
}

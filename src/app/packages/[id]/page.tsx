import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Leaf,
  Mail,
  MapPin,
  Phone,
  Star,
  Users,
} from "lucide-react";

import {
  publicApiFetch,
  type ApiPackage,
  type ApiReview,
} from "@/lib/api-client";
import { formatCurrency } from "@/lib/dashboard/format";
import { BookingForm } from "@/components/packages/booking-form";
import { CategoryIcon } from "@/components/dashboard/admin/shared";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1555244162-803834f70033?q=80&w=1600&auto=format&fit=crop";
const COURSES = ["Starter", "Main", "Side", "Dessert", "Drink"] as const;

interface PackageReviews {
  reviews: ApiReview[];
  averageRating: number | null;
  total: number;
}

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-fA-F]{24}$/.test(id)) notFound();

  const [pkgRes, reviewsRes] = await Promise.all([
    publicApiFetch<ApiPackage>(`/api/packages/${id}`, undefined, 0),
    publicApiFetch<PackageReviews>(`/api/reviews/package/${id}`),
  ]);

  if (!pkgRes?.data) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-24 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">
          Package unavailable
        </h1>
        <p className="mt-3 text-muted-foreground">
          This package couldn&apos;t be loaded right now — it may have been
          removed, or the service is briefly unreachable.
        </p>
        <Link
          href="/packages"
          className="mt-8 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90"
        >
          Browse all packages
        </Link>
      </main>
    );
  }

  const pkg = pkgRes.data;
  const reviews = reviewsRes?.data;
  const menuByCourse = COURSES.map((course) => ({
    course,
    items: (pkg.menuItems ?? []).filter((item) => item.category === course),
  })).filter((group) => group.items.length);

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <Link
        href="/packages"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition hover:opacity-80"
      >
        <ArrowLeft className="size-4" /> All packages
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0">
          <div className="relative aspect-[16/9] overflow-hidden rounded-[2rem] bg-accent">
            <Image
              src={pkg.imageUrl || FALLBACK_IMAGE}
              alt={pkg.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 60vw"
              className="object-cover"
            />
            {pkg.category?.name ? (
              <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-background/90 px-3 py-1.5 text-xs font-medium backdrop-blur">
                <CategoryIcon icon={pkg.category.icon ?? ""} className="size-3.5 text-primary" />
                {pkg.category.name}
              </span>
            ) : null}
          </div>

          <h1 className="mt-8 text-3xl font-semibold tracking-tight sm:text-4xl">
            {pkg.name}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <span className="tabular-nums">
              <span className="text-lg font-semibold text-foreground">
                {formatCurrency(pkg.pricePerGuest)}
              </span>{" "}
              / guest
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="size-4 text-primary" />
              {pkg.minGuests}–{pkg.maxGuests} guests
            </span>
            {reviews?.averageRating ? (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Star className="size-4 fill-amber-400 text-amber-400" />
                {reviews.averageRating} ({reviews.total} review
                {reviews.total === 1 ? "" : "s"})
              </span>
            ) : null}
            {pkg.dietaryTags?.length ? (
              <span className="inline-flex items-center gap-1.5">
                <Leaf className="size-4 text-primary" />
                {pkg.dietaryTags.join(" · ")}
              </span>
            ) : null}
          </div>
          {pkg.description ? (
            <p className="mt-5 max-w-3xl leading-relaxed text-muted-foreground">
              {pkg.description}
            </p>
          ) : null}

          {/* Menu */}
          <section className="mt-12">
            <h2 className="text-2xl font-semibold tracking-tight">The menu</h2>
            {menuByCourse.length ? (
              <div className="mt-6 space-y-8">
                {menuByCourse.map(({ course, items }) => (
                  <div key={course}>
                    <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
                      {course}
                    </h3>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      {items.map((item, i) => (
                        <article
                          key={`${item.name}-${i}`}
                          className="flex h-full flex-col rounded-3xl border border-border/80 bg-card p-5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <h4 className="font-semibold">{item.name}</h4>
                            {item.dietaryTag ? (
                              <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
                                {item.dietaryTag}
                              </span>
                            ) : null}
                          </div>
                          {item.description ? (
                            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                              {item.description}
                            </p>
                          ) : null}
                        </article>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                Menu details are being composed by the catering manager.
              </p>
            )}
          </section>

          {/* Manager */}
          {pkg.manager ? (
            <section className="mt-12 rounded-3xl border border-border/80 bg-card p-6">
              <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
                <Building2 className="size-5 text-primary" />
                {pkg.manager.businessName ?? pkg.manager.name}
              </h2>
              {pkg.manager.businessDescription ? (
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {pkg.manager.businessDescription}
                </p>
              ) : null}
              <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                {pkg.manager.businessAddress ? (
                  <li className="flex gap-2.5">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                    {pkg.manager.businessAddress}
                  </li>
                ) : null}
                {pkg.manager.businessPhone || pkg.manager.phone ? (
                  <li className="flex gap-2.5">
                    <Phone className="mt-0.5 size-4 shrink-0 text-primary" />
                    {pkg.manager.businessPhone ?? pkg.manager.phone}
                  </li>
                ) : null}
                {pkg.manager.businessEmail || pkg.manager.email ? (
                  <li className="flex gap-2.5">
                    <Mail className="mt-0.5 size-4 shrink-0 text-primary" />
                    {pkg.manager.businessEmail ?? pkg.manager.email}
                  </li>
                ) : null}
              </ul>
            </section>
          ) : null}

          {/* Reviews */}
          {reviews?.reviews?.length ? (
            <section className="mt-12">
              <h2 className="text-2xl font-semibold tracking-tight">
                Guest reviews
              </h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {reviews.reviews.map((review) => (
                  <figure
                    key={review.id}
                    className="flex h-full flex-col rounded-3xl border border-border/80 bg-card p-5"
                  >
                    <div
                      className="flex gap-0.5"
                      aria-label={`Rated ${review.rating} out of 5`}
                    >
                      {Array.from({ length: 5 }).map((_, star) => (
                        <Star
                          key={star}
                          className={
                            star < review.rating
                              ? "size-4 fill-amber-400 text-amber-400"
                              : "size-4 text-muted-foreground/40"
                          }
                        />
                      ))}
                    </div>
                    <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                      “{review.comment}”
                    </blockquote>
                    <figcaption className="mt-4 text-sm font-semibold">
                      {review.customer?.name ?? "GrandFeast customer"}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <BookingForm pkg={pkg} />
        </aside>
      </div>
    </main>
  );
}

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  ChefHat,
  CreditCard,
  Handshake,
  Leaf,
  Quote,
  Search,
  ShieldCheck,
  Star,
  Wallet,
} from "lucide-react";

import {
  publicApiFetch,
  type ApiCategory,
  type ApiPackage,
  type ApiReview,
} from "@/lib/api-client";
import { PackageCard } from "@/components/packages/package-card";
import { Reveal } from "@/components/home/reveal";
import { CategoryIcon } from "@/components/dashboard/admin/shared";

export const metadata = {
  title: "GrandFeast — Catering & Events",
  description:
    "Book trusted catering managers for weddings, corporate events, and gatherings. Fixed per-guest prices, composed menus, pay in full after your event.",
};

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=2400&auto=format&fit=crop";

const STEPS = [
  { Icon: Search, title: "Browse packages", text: "Compare fixed per-guest prices, full menus, and guest ranges from local catering managers." },
  { Icon: CalendarCheck, title: "Send a request", text: "Pick your date, venue, and guest count. The total is calculated for you — no negotiation, no surprises." },
  { Icon: ChefHat, title: "We cater the day", text: "Your manager confirms, prepares, and serves. Follow every step from Confirmed to Completed." },
  { Icon: CreditCard, title: "Pay after completion", text: "Payment unlocks only when the event is Completed. One full online payment, verified by our server." },
];

const PILLARS = [
  { Icon: Wallet, title: "Fixed, honest pricing", text: "Every package shows its per-guest price upfront. The total you see is the total you pay." },
  { Icon: ShieldCheck, title: "Verified managers", text: "Catering partners are approved by our team, and every booking is tracked on the platform." },
  { Icon: BadgeCheck, title: "Pay after the event", text: "No advance, no partial payments. You pay in full only once your event is completed." },
  { Icon: Leaf, title: "Menus for everyone", text: "Halal, vegetarian, and dietary options are labelled on every package and menu item." },
  { Icon: Handshake, title: "Support that answers", text: "Report an issue from your booking and our admin team steps in — before, during, or after." },
];

async function getHomeData() {
  const [featured, latest, categories, testimonials] = await Promise.all([
    publicApiFetch<ApiPackage[]>("/api/packages", { featured: true, limit: 6 }),
    publicApiFetch<ApiPackage[]>("/api/packages", { limit: 6, sort: "newest" }),
    publicApiFetch<ApiCategory[]>("/api/categories"),
    publicApiFetch<ApiReview[]>("/api/reviews/testimonials", { limit: 6 }),
  ]);
  return {
    packages: featured?.data?.length ? featured.data : (latest?.data ?? []),
    categories: categories?.data ?? [],
    testimonials: testimonials?.data ?? [],
    apiDown: !featured && !latest,
  };
}

export default async function HomePage() {
  const { packages, categories, testimonials, apiDown } = await getHomeData();
  return (
    <main className="flex-1">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <Image src={HERO_IMAGE} alt="A beautifully set banquet table ready for guests" fill priority sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-black/20" />
        </div>
        <div className="relative mx-auto w-full max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:px-8 lg:py-40">
          <Reveal className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-amber-200">GrandFeast catering</p>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Feasts worth gathering for, without the haggling.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              Book trusted catering managers for weddings, corporate events, and family gatherings. Fixed per-guest prices, composed menus, and payment only after your event is complete.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/packages" className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg transition hover:opacity-90">
                Explore Catering Services <ArrowRight className="size-4" />
              </Link>
              <Link href="/register" className="inline-flex items-center gap-2 rounded-full bg-white/10 px-7 py-3.5 text-sm font-semibold text-white ring-1 ring-white/40 backdrop-blur transition hover:bg-white/20">
                Become a Catering Partner
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Featured</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Catering packages guests remember</h2>
            </div>
            <Link href="/packages" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition hover:opacity-80">
              View All Packages <ArrowRight className="size-4" />
            </Link>
          </div>
        </Reveal>
        {packages.length ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg, i) => (
              <Reveal key={pkg.id} delay={(i % 3) * 0.08} className="h-full">
                <PackageCard pkg={pkg} />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-3xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
            <ChefHat className="mx-auto size-10 text-primary" />
            <h3 className="mt-4 text-lg font-semibold">{apiDown ? "Packages are taking a short break" : "Packages coming soon"}</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              {apiDown ? "We couldn't reach the package service just now. Please try again in a moment." : "Our catering managers are composing their first menus. Check back soon."}
            </p>
            <Link href="/packages" className="mt-6 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90">Browse packages</Link>
          </div>
        )}
      </section>

      <section className="border-y border-border/70 bg-card/50">
        <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <Reveal>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Simple by design</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">How GrandFeast works</h2>
          </Reveal>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 0.08} className="h-full">
                <div className="h-full rounded-3xl border border-border/80 bg-background p-6">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground"><Icon className="size-6" /></span>
                  <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Step {i + 1}</p>
                  <h3 className="mt-1.5 text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {categories.length ? (
        <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <Reveal>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Every occasion</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Popular catering categories</h2>
          </Reveal>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat, i) => (
              <Reveal key={cat.id} delay={(i % 3) * 0.06}>
                <Link href={`/packages?category=${cat.id}`} className="group flex h-full items-start gap-4 rounded-3xl border border-border/80 bg-card p-6 transition hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                    <CategoryIcon icon={cat.icon ?? ""} className="size-6" />
                  </span>
                  <span>
                    <span className="flex items-center gap-2 font-semibold">
                      {cat.name}
                      {typeof cat.packageCount === "number" ? (
                        <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground tabular-nums">{cat.packageCount}</span>
                      ) : null}
                    </span>
                    <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{cat.description ?? "Menus composed for this occasion."}</span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}

      <section className="border-y border-border/70 bg-primary text-primary-foreground">
        <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <Reveal><h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Why choose GrandFeast?</h2></Reveal>
          <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
            {PILLARS.map(({ Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 0.06}>
                <Icon className="size-8 opacity-90" />
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed opacity-85">{text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {testimonials.length ? (
        <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <Reveal>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">From our guests</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Events people still talk about</h2>
          </Reveal>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((review, i) => (
              <Reveal key={review.id} delay={(i % 3) * 0.08} className="h-full">
                <figure className="flex h-full flex-col rounded-3xl border border-border/80 bg-card p-6">
                  <Quote className="size-6 text-primary" />
                  <div className="mt-4 flex gap-0.5" aria-label={`Rated ${review.rating} out of 5`}>
                    {Array.from({ length: 5 }).map((_, star) => (
                      <Star key={star} className={star < review.rating ? "size-4 fill-amber-400 text-amber-400" : "size-4 text-muted-foreground/40"} />
                    ))}
                  </div>
                  <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">“{review.comment}”</blockquote>
                  <figcaption className="mt-5 border-t border-border/70 pt-4">
                    <p className="text-sm font-semibold">{review.customer?.name ?? "GrandFeast customer"}</p>
                    {review.packageName ? <p className="text-xs text-muted-foreground">{review.packageName}</p> : null}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mx-auto w-full max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pt-16 lg:pb-20">
        <Reveal>
          <div className="overflow-hidden rounded-[2rem] bg-accent px-6 py-14 text-center text-accent-foreground sm:px-12">
            <ChefHat className="mx-auto size-12" />
            <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Run a catering business? Serve your next event with GrandFeast.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed opacity-85 sm:text-base">
              Publish packages with fixed prices, receive booking requests, and get paid in full after every completed event. Create an account, then request manager access from your dashboard.
            </p>
            <Link href="/register" className="mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
              Become a Catering Partner <ArrowRight className="size-4" />
            </Link>
          </div>
        </Reveal>
      </section>
    </main>
  );
}

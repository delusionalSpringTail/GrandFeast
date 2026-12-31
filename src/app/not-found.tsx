import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";

export const metadata = { title: "Page not found — GrandFeast" };

export default function NotFoundPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-24">
      <div className="max-w-md text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <UtensilsCrossed className="size-7" />
        </span>
        <p className="mt-6 text-sm font-semibold uppercase tracking-[0.2em] text-primary">
          404
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          This dish isn&apos;t on the menu
        </h1>
        <p className="mt-3 text-muted-foreground">
          The page you&apos;re looking for doesn&apos;t exist or has moved.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90"
          >
            Back to home
          </Link>
          <Link
            href="/packages"
            className="rounded-full border border-border px-6 py-3 text-sm font-medium transition hover:bg-accent hover:text-accent-foreground"
          >
            Browse packages
          </Link>
        </div>
      </div>
    </main>
  );
}

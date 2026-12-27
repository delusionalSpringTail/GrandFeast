import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { BrandLogo } from "@/components/navbar/brand-logo";

/**
 * Standalone shell for /login and /register: no site navbar, just a quiet
 * brand bar, a centered card on a warm wash, and a small footer line.
 */
export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <main className="relative flex min-h-dvh flex-1 flex-col bg-background">
      {/* Subtle spruce/sand wash, kept behind everything. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-primary/8 blur-3xl" />
        <div className="absolute -right-40 -bottom-48 h-96 w-96 rounded-full bg-accent/60 blur-3xl" />
        <div className="absolute -bottom-56 -left-40 h-80 w-80 rounded-full bg-primary/6 blur-3xl" />
      </div>

      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-6 sm:px-8 sm:pt-8">
        <BrandLogo />
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted-foreground outline-none transition hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 motion-reduce:transition-none"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to home
        </Link>
      </header>

      <div className="relative flex flex-1 items-start justify-center px-4 py-10 sm:items-center sm:px-6 sm:py-14">
        <section className="w-full max-w-[460px] rounded-[1.75rem] border border-border/80 bg-card p-6 text-card-foreground shadow-[0_24px_60px_-32px_rgb(0_0_0/0.28)] sm:p-10">
          <h1 className="text-[1.65rem] leading-tight font-bold tracking-tight">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {subtitle}
          </p>
          <div className="mt-7">{children}</div>
        </section>
      </div>

      <footer className="relative px-5 pb-7 text-center text-xs text-muted-foreground sm:px-8">
        © {new Date().getFullYear()} GrandFeast · Catering &amp; events,
        composed with care.
      </footer>
    </main>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Menu } from "lucide-react";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { BrandLogo } from "@/components/navbar/brand-logo";
import { UserAvatar } from "@/components/navbar/user-menu";
import type { DashboardSessionUser } from "@/lib/dashboard/auth-guard";
import {
  DASHBOARD_CTA,
  DASHBOARD_NAV,
  ROLE_TAG_LABELS,
  WORKSPACE_LABELS,
} from "@/lib/dashboard/nav-config";
import type { UserRole } from "@/lib/dashboard/types";

import { SidebarNav } from "./sidebar";

function currentTitle(pathname: string | null, role: UserRole): string {
  if (!pathname) return "Overview";
  let best = "Overview";
  let bestLength = 0;
  for (const group of DASHBOARD_NAV[role]) {
    for (const item of group.items) {
      if (
        (pathname === item.href || pathname.startsWith(`${item.href}/`)) &&
        item.href.length > bestLength
      ) {
        best = item.label;
        bestLength = item.href.length;
      }
    }
  }
  return best;
}

export function DashboardTopbar({
  role,
  user,
}: {
  role: UserRole;
  user: DashboardSessionUser;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const cta = DASHBOARD_CTA[role];
  const CtaIcon = cta.icon;

  // Auto-close the drawer on route change (render-time adjustment).
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  return (
    <div className="sticky top-0 z-30 bg-background/85 pt-5 backdrop-blur-xl">
      <div className="flex items-center gap-3 rounded-3xl border border-border/80 bg-card/80 px-4 py-3 shadow-xs sm:px-5">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            render={
              <button
                type="button"
                aria-label="Open dashboard menu"
                className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
              />
            }
          >
            <Menu aria-hidden="true" className="size-5" />
          </SheetTrigger>
          <SheetContent
            side="left"
            className="flex w-[min(88vw,20rem)] flex-col gap-0 overflow-y-auto p-5"
          >
            <SheetTitle className="sr-only">
              {WORKSPACE_LABELS[role]} menu
            </SheetTitle>
            <BrandLogo onNavigate={() => setOpen(false)} />
            <span className="mt-4 inline-flex w-fit rounded-full bg-accent px-3 py-1 text-[11px] font-semibold tracking-wide text-accent-foreground uppercase">
              {WORKSPACE_LABELS[role]}
            </span>
            <div className="mt-5 flex-1">
              <SidebarNav role={role} onNavigate={() => setOpen(false)} />
            </div>
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className="mt-5 flex min-h-11 items-center gap-2.5 rounded-full px-3.5 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              Back to Site
            </Link>
          </SheetContent>
        </Sheet>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            {WORKSPACE_LABELS[role]}
          </p>
          <h1 className="truncate text-lg leading-tight font-semibold tracking-tight text-foreground sm:text-xl">
            {currentTitle(pathname, role)}
          </h1>
        </div>

        <span className="hidden rounded-full bg-accent px-3 py-1 text-[11px] font-semibold tracking-wide text-accent-foreground uppercase sm:inline-flex">
          {ROLE_TAG_LABELS[role]}
        </span>

        <Link
          href={cta.href}
          className={cn(
            buttonVariants({ variant: "default" }),
            "hidden h-10 shrink-0 rounded-full px-4 whitespace-nowrap md:inline-flex",
          )}
        >
          <CtaIcon aria-hidden="true" />
          {cta.label}
        </Link>

        <UserAvatar user={user} className="size-10 shrink-0" />
      </div>
    </div>
  );
}

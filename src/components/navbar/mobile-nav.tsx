"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Settings,
  UserRound,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { BrandLogo } from "./brand-logo";
import { ROLE_TAG_LABELS } from "@/lib/dashboard/nav-config";
import { normalizeRole } from "@/lib/dashboard/types";
import {
  AUTH_LINKS,
  NAV_LINKS,
  accountMenuHref,
  isActiveRoute,
} from "./nav-config";
import {
  ManagerRequestAction,
  RoleBadge,
  UserAvatar,
  getDisplayName,
  useSignOut,
  type NavbarUser,
} from "./user-menu";

/**
 * Menu trigger + slide-over drawer for viewports below lg. On phones a
 * compact avatar (or its skeleton) sits beside the trigger when signed in;
 * from md up the full auth area in the bar covers that job.
 */
export function MobileNav({
  user,
  isPending,
  pathname,
}: {
  user: NavbarUser | null;
  isPending: boolean;
  pathname: string | null;
}) {
  const [open, setOpen] = useState(false);
  const { isSigningOut, signOutAndRedirect } = useSignOut();

  // Close on route change (link clicks also close immediately below).
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setOpen(false);
  }

  const close = () => setOpen(false);
  const { login, register } = AUTH_LINKS;

  return (
    <div className="flex items-center gap-2">
      {isPending ? (
        <Skeleton
          aria-hidden="true"
          className="size-9 rounded-full motion-reduce:animate-none md:hidden"
        />
      ) : user ? (
        <span className="md:hidden">
          <UserAvatar user={user} className="size-9" />
        </span>
      ) : null}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          render={
            <button
              type="button"
              aria-label="Open menu"
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card/80 text-foreground shadow-xs outline-none transition-colors",
                "hover:bg-accent hover:text-accent-foreground",
                "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              )}
            />
          }
        >
          <Menu aria-hidden="true" className="size-5" />
        </SheetTrigger>

        <SheetContent
          side="right"
          className="w-[min(88vw,24rem)] gap-0 p-0"
          aria-describedby={undefined}
        >
          <SheetTitle className="sr-only">Menu</SheetTitle>

          <div className="border-b border-border px-5 py-4 pr-14">
            <BrandLogo onNavigate={close} />
          </div>

          <nav aria-label="Mobile" className="overflow-y-auto px-3 py-4">
            <ul className="space-y-1">
              {NAV_LINKS.map((link) => {
                const active = isActiveRoute(pathname, link.href);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={close}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-base font-medium whitespace-nowrap outline-none transition-colors",
                        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                        active
                          ? "bg-primary text-primary-foreground shadow-sm hover:bg-primary hover:text-primary-foreground"
                          : "text-foreground hover:bg-accent hover:text-accent-foreground",
                      )}
                    >
                      {link.label}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-1.5 shrink-0 rounded-full",
                          active ? "bg-primary-foreground" : "bg-transparent",
                        )}
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mt-auto space-y-3 border-t border-border bg-muted/40 px-5 py-5">
            {isPending ? (
              <div aria-busy="true" className="space-y-3">
                <span className="sr-only">Loading account</span>
                <Skeleton
                  aria-hidden="true"
                  className="h-12 w-full rounded-full motion-reduce:animate-none"
                />
                <Skeleton
                  aria-hidden="true"
                  className="h-12 w-full rounded-full motion-reduce:animate-none"
                />
              </div>
            ) : user ? (
              <>
                <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5">
                  <UserAvatar user={user} className="size-11" />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-sm font-semibold text-foreground">
                      {getDisplayName(user)}
                    </span>
                    {user.email ? (
                      <span className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </span>
                    ) : null}
                    {user.phone ? (
                      <span className="truncate text-xs text-muted-foreground tabular-nums">
                        {user.phone}
                      </span>
                    ) : null}
                    <RoleBadge role={user.role} />
                  </div>
                </div>
                <Link
                  href={`/dashboard/${normalizeRole(user.role)}`}
                  onClick={close}
                  aria-current={
                    pathname?.startsWith("/dashboard") ? "page" : undefined
                  }
                  className={cn(
                    buttonVariants({ variant: "default" }),
                    "h-11 w-full rounded-full text-sm",
                  )}
                >
                  <LayoutDashboard aria-hidden="true" />
                  Dashboard
                  <span className="rounded-full bg-primary-foreground/20 px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                    {ROLE_TAG_LABELS[normalizeRole(user.role)]}
                  </span>
                </Link>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href={accountMenuHref(user.role, "profile")}
                    onClick={close}
                    aria-current={
                      pathname === accountMenuHref(user.role, "profile")
                        ? "page"
                        : undefined
                    }
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "h-11 rounded-full text-sm hover:bg-accent hover:text-accent-foreground",
                    )}
                  >
                    <UserRound aria-hidden="true" />
                    Profile
                  </Link>
                  <Link
                    href={accountMenuHref(user.role, "settings")}
                    onClick={close}
                    aria-current={
                      pathname === accountMenuHref(user.role, "settings")
                        ? "page"
                        : undefined
                    }
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "h-11 rounded-full text-sm hover:bg-accent hover:text-accent-foreground",
                    )}
                  >
                    <Settings aria-hidden="true" />
                    Settings
                  </Link>
                </div>
                <ManagerRequestAction user={user} variant="sheet" />
                <Button
                  type="button"
                  variant="destructive"
                  disabled={isSigningOut}
                  onClick={() => {
                    void signOutAndRedirect().then(close);
                  }}
                  className="h-11 w-full rounded-full text-sm"
                >
                  {isSigningOut ? (
                    <LoaderCircle
                      aria-hidden="true"
                      className="animate-spin motion-reduce:animate-none"
                    />
                  ) : (
                    <LogOut aria-hidden="true" />
                  )}
                  {isSigningOut ? "Signing out…" : "Sign out"}
                </Button>
              </>
            ) : (
              <>
                <Link
                  href={register.href}
                  onClick={close}
                  aria-current={pathname === register.href ? "page" : undefined}
                  className={cn(
                    buttonVariants({ variant: "default" }),
                    "h-12 w-full rounded-full text-base shadow-sm",
                  )}
                >
                  {register.label}
                </Link>
                <Link
                  href={login.href}
                  onClick={close}
                  aria-current={pathname === login.href ? "page" : undefined}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "h-12 w-full rounded-full text-base",
                  )}
                >
                  {login.label}
                </Link>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

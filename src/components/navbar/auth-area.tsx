"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AUTH_LINKS } from "./nav-config";
import { UserMenu, type NavbarUser } from "./user-menu";

/**
 * Right-hand auth area (tablet and up). The loading skeleton matches the
 * user pill's footprint so Login/Register never flashes for signed-in
 * users and the bar does not shift when the session resolves.
 */
export function AuthArea({
  user,
  isPending,
  pathname,
}: {
  user: NavbarUser | null;
  isPending: boolean;
  pathname: string | null;
}) {
  if (isPending) {
    return (
      <div aria-busy="true" className="flex items-center">
        <span className="sr-only">Loading account</span>
        <div
          aria-hidden="true"
          className="flex h-11 w-40 items-center gap-2.5 rounded-full border border-border bg-card/60 px-1.5"
        >
          <Skeleton className="size-8 shrink-0 rounded-full motion-reduce:animate-none" />
          <Skeleton className="h-3.5 w-16 rounded-full motion-reduce:animate-none" />
        </div>
      </div>
    );
  }

  if (user) return <UserMenu user={user} />;

  const { login, register } = AUTH_LINKS;

  return (
    <div className="flex items-center gap-1.5 whitespace-nowrap">
      <Link
        href={login.href}
        aria-current={pathname === login.href ? "page" : undefined}
        className={cn(
          buttonVariants({ variant: "ghost" }),
          "h-11 rounded-full px-4 text-sm hover:bg-accent hover:text-accent-foreground",
          pathname === login.href &&
            "bg-accent text-accent-foreground hover:bg-accent hover:text-accent-foreground",
        )}
      >
        {login.label}
      </Link>
      <Link
        href={register.href}
        aria-current={pathname === register.href ? "page" : undefined}
        className={cn(
          buttonVariants({ variant: "default" }),
          "h-11 rounded-full px-5 text-sm shadow-sm hover:bg-primary/85 hover:text-primary-foreground",
          pathname === register.href &&
            "ring-2 ring-ring ring-offset-2 ring-offset-background",
        )}
      >
        {register.label}
      </Link>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarCheck,
  ChevronDown,
  LoaderCircle,
  LogOut,
  Settings,
  UserRound,
} from "lucide-react";

import { signOut } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ACCOUNT_MENU_ITEMS, type AccountMenuItem } from "./nav-config";

export type NavbarUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string | null;
};

/** Display name with email-prefix fallback so the pill is never empty. */
export function getDisplayName(user: NavbarUser): string {
  const name = user.name?.trim();
  if (name) return name;
  const emailPrefix = user.email?.split("@")[0]?.trim();
  return emailPrefix || "Account";
}

/**
 * Initials for the avatar fallback: first + last name initial, a single
 * initial for one-word names, or the email initial when name is missing.
 */
export function getInitials(user: NavbarUser): string {
  const words = user.name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (words.length >= 2) {
    return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
  }
  if (words.length === 1) return words[0][0].toUpperCase();
  const emailInitial = user.email?.trim()[0];
  return emailInitial ? emailInitial.toUpperCase() : "?";
}

export function UserAvatar({
  user,
  className,
  fallbackClassName,
}: {
  user: NavbarUser;
  className?: string;
  fallbackClassName?: string;
}) {
  const image = user.image?.trim() ? user.image : undefined;

  return (
    <Avatar className={className}>
      <AvatarImage src={image} alt={getDisplayName(user)} />
      <AvatarFallback
        className={cn(
          "bg-accent font-semibold text-accent-foreground",
          fallbackClassName,
        )}
      >
        {getInitials(user)}
      </AvatarFallback>
    </Avatar>
  );
}

function RoleBadge({ role }: { role?: string | null }) {
  if (!role || role === "user") return null;
  return (
    <span className="inline-flex w-fit shrink-0 items-center rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium capitalize text-accent-foreground">
      {role}
    </span>
  );
}

/**
 * Shared sign-out: ends the Better Auth session, refreshes server
 * components, and sends the user to /login only when they are on a
 * protected route.
 */
export function useSignOut() {
  const router = useRouter();
  const pathname = usePathname();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function signOutAndRedirect() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOut();
      router.refresh();
      if (pathname?.startsWith("/dashboard")) {
        router.replace("/login");
      }
    } finally {
      setIsSigningOut(false);
    }
  }

  return { isSigningOut, signOutAndRedirect };
}

const ACCOUNT_ICONS: Record<AccountMenuItem["icon"], typeof UserRound> = {
  profile: UserRound,
  bookings: CalendarCheck,
  settings: Settings,
};

export function UserMenu({ user }: { user: NavbarUser }) {
  const { isSigningOut, signOutAndRedirect } = useSignOut();
  const displayName = getDisplayName(user);
  const firstName = displayName.split(/\s+/)[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={`Account menu for ${displayName}`}
            className={cn(
              "flex h-11 shrink-0 items-center gap-2.5 rounded-full border border-border bg-card/80 py-1 pr-3 pl-1 text-sm font-medium whitespace-nowrap shadow-xs outline-none transition-colors",
              "hover:bg-accent/60 data-popup-open:bg-accent/70",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              "[&[data-popup-open]_.nav-chevron]:rotate-180",
            )}
          />
        }
      >
        <UserAvatar user={user} className="size-9" />
        {/* Compact first name on tablet, full name from lg up. */}
        <span aria-hidden="true" className="max-w-24 truncate lg:hidden">
          {firstName}
        </span>
        <span
          aria-hidden="true"
          className="hidden max-w-32 truncate lg:inline xl:max-w-40"
        >
          {displayName}
        </span>
        {isSigningOut ? (
          <LoaderCircle
            aria-hidden="true"
            className="size-4 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none"
          />
        ) : (
          <ChevronDown
            aria-hidden="true"
            className="nav-chevron size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none"
          />
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-72 rounded-2xl p-2"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-2 font-normal">
            <span className="flex items-center gap-3">
              <UserAvatar user={user} className="size-10" />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-sm font-semibold text-foreground">
                  {displayName}
                </span>
                {user.email ? (
                  <span className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </span>
                ) : null}
                <RoleBadge role={user.role} />
              </span>
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        {ACCOUNT_MENU_ITEMS.map((item) => {
          const Icon = ACCOUNT_ICONS[item.icon];
          const content = (
            <>
              <Icon aria-hidden="true" />
              <span className="flex-1">{item.label}</span>
              {!item.href ? (
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                  Soon
                </span>
              ) : null}
            </>
          );
          return item.href ? (
            <DropdownMenuItem
              key={item.label}
              render={<Link href={item.href} />}
              className="rounded-xl px-2.5 py-2"
            >
              {content}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              key={item.label}
              disabled
              className="rounded-xl px-2.5 py-2"
            >
              {content}
            </DropdownMenuItem>
          );
        })}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          disabled={isSigningOut}
          onClick={() => void signOutAndRedirect()}
          className="rounded-xl px-2.5 py-2"
        >
          {isSigningOut ? (
            <LoaderCircle
              aria-hidden="true"
              className="animate-spin motion-reduce:animate-none"
            />
          ) : (
            <LogOut aria-hidden="true" />
          )}
          <span className="flex-1">
            {isSigningOut ? "Signing out…" : "Sign out"}
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { RoleBadge };

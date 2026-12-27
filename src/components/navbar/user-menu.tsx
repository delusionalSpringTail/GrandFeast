"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  Check,
  ChevronDown,
  Clock,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Settings,
  UserRound,
} from "lucide-react";

import { toast } from "sonner";

import { signOut, useSession } from "@/lib/auth-client";
import { requestManagerRole } from "@/lib/actions/request-manager-role";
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
import { ROLE_TAG_LABELS } from "@/lib/dashboard/nav-config";
import { normalizeRole } from "@/lib/dashboard/types";
import { ACCOUNT_MENU_ITEMS, type AccountMenuItem } from "./nav-config";

export type NavbarUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  /** "user" | "admin" | "manager"; legacy/missing values count as "user". */
  role?: string | null;
  phone?: string | null;
  managerRequest?: boolean | null;
  isBlocked?: boolean | null;
};

/** Admins/managers hold elevated access; everyone else is a regular user. */
export function hasElevatedRole(user: NavbarUser): boolean {
  return user.role === "admin" || user.role === "manager";
}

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
  // Only elevated roles get a badge; regular (and legacy) users stay clean.
  if (role !== "admin" && role !== "manager") return null;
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
      toast.success("Signed out");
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

/**
 * "Request Manager Access" for regular users, shared by the desktop
 * dropdown (`menu`) and the mobile sheet (`sheet`). Calls the
 * requestManagerRole server action (the server re-checks the session,
 * blocked flag, and role), shows inline feedback, then refetches the
 * session so the UI flips to "Manager Request Pending" immediately.
 * Renders nothing for admins/managers.
 */
export function ManagerRequestAction({
  user,
  variant,
}: {
  user: NavbarUser;
  variant: "menu" | "sheet";
}) {
  const { refetch } = useSession();
  const [status, setStatus] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [error, setError] = useState<string | null>(null);

  if (hasElevatedRole(user)) return null;

  const pending = user.managerRequest === true || status === "sent";

  async function handleRequest() {
    if (status === "sending" || pending) return;
    setStatus("sending");
    setError(null);
    const result = await requestManagerRole();
    if (result.ok) {
      setStatus("sent");
      toast.success("Manager request sent");
      await refetch();
    } else {
      setStatus("error");
      setError(result.error);
      toast.error(result.error);
    }
  }

  if (pending) {
    const content = (
      <>
        {status === "sent" ? (
          <Check aria-hidden="true" />
        ) : (
          <Clock aria-hidden="true" />
        )}
        <span className="flex-1">Manager Request Pending</span>
      </>
    );
    return variant === "menu" ? (
      <DropdownMenuItem disabled className="rounded-xl px-2.5 py-2">
        {content}
      </DropdownMenuItem>
    ) : (
      <div className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-muted px-4 text-sm font-medium text-muted-foreground [&_svg]:size-4">
        {content}
      </div>
    );
  }

  const label =
    status === "sending" ? "Sending request…" : "Request Manager Access";
  const icon =
    status === "sending" ? (
      <LoaderCircle
        aria-hidden="true"
        className="animate-spin motion-reduce:animate-none"
      />
    ) : (
      <Briefcase aria-hidden="true" />
    );

  if (variant === "menu") {
    return (
      <DropdownMenuItem
        closeOnClick={false}
        disabled={status === "sending"}
        onClick={() => void handleRequest()}
        className="rounded-xl px-2.5 py-2"
      >
        {icon}
        <span className="flex min-w-0 flex-1 flex-col">
          <span>{label}</span>
          {error ? (
            <span role="alert" className="text-xs text-destructive">
              {error}
            </span>
          ) : null}
        </span>
      </DropdownMenuItem>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={status === "sending"}
        onClick={() => void handleRequest()}
        className={cn(
          "flex h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground shadow-xs outline-none transition-colors [&_svg]:size-4",
          "hover:bg-accent/60 disabled:pointer-events-none disabled:opacity-60",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        )}
      >
        {icon}
        {label}
      </button>
      {error ? (
        <p role="alert" className="text-center text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const ACCOUNT_ICONS: Record<AccountMenuItem["icon"], typeof UserRound> = {
  profile: UserRound,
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
                {user.phone ? (
                  <span className="truncate text-xs text-muted-foreground tabular-nums">
                    {user.phone}
                  </span>
                ) : null}
                <RoleBadge role={user.role} />
              </span>
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          render={<Link href={`/dashboard/${normalizeRole(user.role)}`} />}
          className="rounded-xl bg-accent/60 px-2.5 py-2 font-semibold"
        >
          <LayoutDashboard aria-hidden="true" />
          <span className="flex-1">Dashboard</span>
          {/* Light pill, not bg-primary: the menu item's focus style recolors
              every descendant to text-accent-foreground, which was unreadable
              dark-on-spruce. Accent-foreground stays legible on
              primary-foreground in both themes, hovered or not. */}
          <span className="rounded-full bg-primary-foreground px-2 py-0.5 text-[11px] font-semibold text-primary shadow-xs ring-1 ring-primary/20">
            {ROLE_TAG_LABELS[normalizeRole(user.role)]}
          </span>
        </DropdownMenuItem>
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

        <ManagerRequestAction user={user} variant="menu" />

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

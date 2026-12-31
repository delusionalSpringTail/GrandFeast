/**
 * Single source of truth for the navbar's brand, links, and account menu.
 * Edit this file to rename the brand or change routes — no component
 * changes needed.
 */

export const BRAND = {
  /** Full brand name, used for aria labels and metadata. */
  name: "GrandFeast",
  /** Two-tone wordmark: [lead, accent]. Set accent to "" for one tone. */
  nameParts: ["Grand", "Feast"] as const,
  tagline: "Catering & events",
  href: "/",
} as const;

export type NavLink = {
  label: string;
  href: string;
};

export const NAV_LINKS: readonly NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Catering Services", href: "/packages" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;

export const AUTH_LINKS = {
  login: { label: "Login", href: "/login" },
  register: { label: "Register", href: "/register" },
} as const;

/**
 * Account dropdown slots. Routes are role-scoped dashboard pages
 * (/dashboard/<role>/profile and /dashboard/<role>/settings), so the
 * href is built from the signed-in user's normalized role.
 */
export type AccountMenuItem = {
  label: string;
  icon: "profile" | "settings";
  /** Dashboard sub-route appended to /dashboard/<role>. */
  segment: "profile" | "settings";
};

export const ACCOUNT_MENU_ITEMS: readonly AccountMenuItem[] = [
  { label: "Profile", icon: "profile", segment: "profile" },
  { label: "Account settings", icon: "settings", segment: "settings" },
] as const;

export function accountMenuHref(
  role: string | null | undefined,
  segment: AccountMenuItem["segment"],
): string {
  const normalized =
    role === "admin" || role === "manager" ? role : "user";
  return `/dashboard/${normalized}/${segment}`;
}

/** Exact match for "/", prefix match for nested routes. */
export function isActiveRoute(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

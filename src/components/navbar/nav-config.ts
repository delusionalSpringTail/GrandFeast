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
  { label: "Catering Services", href: "/catering-services" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;

export const AUTH_LINKS = {
  login: { label: "Login", href: "/login" },
  register: { label: "Register", href: "/register" },
} as const;

/**
 * Account dropdown slots. Items without an `href` render disabled with a
 * "Soon" badge instead of dead links — add the real route here to enable
 * one (e.g. `href: "/dashboard/profile"`).
 */
export type AccountMenuItem = {
  label: string;
  href?: string;
  icon: "profile" | "dashboard" | "settings";
};

export const ACCOUNT_MENU_ITEMS: readonly AccountMenuItem[] = [
  { label: "Profile", icon: "profile" },
  { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
  { label: "Account settings", icon: "settings" },
] as const;

/** Exact match for "/", prefix match for nested routes. */
export function isActiveRoute(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

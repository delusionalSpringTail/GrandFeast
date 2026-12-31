import {
  CalendarCheck,
  CalendarClock,
  ClipboardList,
  FolderTree,
  LayoutDashboard,
  Package,
  Receipt,
  Search,
  Settings,
  UserRound,
  Users,
  UtensilsCrossed,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import type { UserRole } from "./types";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface DashboardNavGroup {
  label?: string;
  items: DashboardNavItem[];
}

export const WORKSPACE_LABELS: Record<UserRole, string> = {
  admin: "Admin Console",
  manager: "Manager Studio",
  user: "Guest Portal",
};

/** Short role tag shown beside the navbar Dashboard link. */
export const ROLE_TAG_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  manager: "Manager",
  user: "Guest",
};

export const DASHBOARD_NAV: Record<UserRole, DashboardNavGroup[]> = {
  admin: [
    {
      items: [
        { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
      ],
    },
    {
      label: "People",
      items: [
        { label: "Managers", href: "/dashboard/admin/managers", icon: UtensilsCrossed },
        { label: "Customers", href: "/dashboard/admin/customers", icon: Users },
      ],
    },
    {
      label: "Catalogue",
      items: [
        { label: "Packages", href: "/dashboard/admin/packages", icon: Package },
        { label: "Categories", href: "/dashboard/admin/categories", icon: FolderTree },
      ],
    },
    {
      label: "Operations",
      items: [
        { label: "Bookings", href: "/dashboard/admin/bookings", icon: CalendarCheck },
        { label: "Transactions", href: "/dashboard/admin/transactions", icon: Receipt },
      ],
    },
    {
      label: "Account",
      items: [
        { label: "Profile", href: "/dashboard/admin/profile", icon: UserRound },
        { label: "Account settings", href: "/dashboard/admin/settings", icon: Settings },
      ],
    },
  ],
  manager: [
    {
      items: [
        { label: "Overview", href: "/dashboard/manager", icon: LayoutDashboard },
        { label: "My Packages", href: "/dashboard/manager/packages", icon: Package },
      ],
    },
    {
      label: "Events",
      items: [
        { label: "Booking Requests", href: "/dashboard/manager/bookings", icon: ClipboardList },
        { label: "Confirmed Events", href: "/dashboard/manager/events", icon: CalendarClock },
        { label: "Payments", href: "/dashboard/manager/payments", icon: Wallet },
      ],
    },
    {
      label: "Account",
      items: [
        { label: "Profile", href: "/dashboard/manager/profile", icon: UserRound },
        { label: "Account settings", href: "/dashboard/manager/settings", icon: Settings },
      ],
    },
  ],
  user: [
    {
      items: [
        { label: "Overview", href: "/dashboard/user", icon: LayoutDashboard },
        { label: "Explore Packages", href: "/dashboard/user/packages", icon: Search },
        { label: "My Bookings", href: "/dashboard/user/bookings", icon: CalendarCheck },
      ],
    },
    {
      label: "Account",
      items: [
        { label: "Profile", href: "/dashboard/user/profile", icon: UserRound },
        { label: "Account settings", href: "/dashboard/user/settings", icon: Settings },
      ],
    },
  ],
};

/** Primary CTA shown in the topbar per role. */
export const DASHBOARD_CTA: Record<
  UserRole,
  { label: string; href: string; icon: LucideIcon }
> = {
  admin: { label: "View Bookings", href: "/dashboard/admin/bookings", icon: CalendarCheck },
  manager: { label: "New Package", href: "/dashboard/manager/packages", icon: Package },
  user: { label: "Explore Packages", href: "/dashboard/user/packages", icon: Search },
};


"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  LoaderCircle,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/navbar/brand-logo";
import {
  UserAvatar,
  getDisplayName,
  useSignOut,
} from "@/components/navbar/user-menu";
import type { DashboardSessionUser } from "@/lib/dashboard/auth-guard";
import { useDashboardStore } from "@/lib/dashboard/data-store-provider";
import {
  DASHBOARD_NAV,
  WORKSPACE_LABELS,
} from "@/lib/dashboard/nav-config";
import type { UserRole } from "@/lib/dashboard/types";

function isActive(pathname: string | null, href: string, role: UserRole) {
  if (!pathname) return false;
  if (href === `/dashboard/${role}`) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav({
  role,
  collapsed = false,
  onNavigate,
}: {
  role: UserRole;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label="Dashboard" className="flex flex-col gap-5">
      {DASHBOARD_NAV[role].map((group, groupIndex) => (
        <div key={group.label ?? groupIndex} className="flex flex-col gap-1">
          {group.label && !collapsed ? (
            <p className="px-3 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              {group.label}
            </p>
          ) : null}
          {group.items.map((item) => {
            const active = isActive(pathname, item.href, role);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-full px-3.5 text-sm font-medium whitespace-nowrap outline-none transition-colors",
                  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  collapsed && "justify-center px-0",
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-accent/70 hover:text-foreground",
                )}
              >
                <Icon aria-hidden="true" className="size-[1.1rem] shrink-0" />
                {!collapsed ? <span className="truncate">{item.label}</span> : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export function DashboardSidebar({
  role,
  user,
  collapsed,
  onToggleCollapsed,
}: {
  role: UserRole;
  user: DashboardSessionUser;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}) {
  const { isSigningOut, signOutAndRedirect } = useSignOut();
  const { actions } = useDashboardStore();

  return (
    <aside
      className={cn(
        "sticky top-28 hidden h-[calc(100dvh-8.5rem)] shrink-0 flex-col overflow-y-auto rounded-3xl border border-border/80 bg-card/80 p-4 shadow-xs backdrop-blur lg:flex",
        collapsed ? "w-[4.9rem]" : "w-72",
      )}
    >
      <div
        className={cn(
          "flex items-center gap-2",
          collapsed ? "flex-col" : "justify-between",
        )}
      >
        {!collapsed ? <BrandLogo /> : null}
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-accent/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {collapsed ? (
            <PanelLeftOpen aria-hidden="true" className="size-4.5" />
          ) : (
            <PanelLeftClose aria-hidden="true" className="size-4.5" />
          )}
        </button>
      </div>

      {!collapsed ? (
        <span className="mt-4 inline-flex w-fit rounded-full bg-accent px-3 py-1 text-[11px] font-semibold tracking-wide text-accent-foreground uppercase">
          {WORKSPACE_LABELS[role]}
        </span>
      ) : null}

      <div className="mt-5 flex-1">
        <SidebarNav role={role} collapsed={collapsed} />
      </div>

      <div className="mt-5 border-t border-border pt-4">
        {!collapsed ? (
          <div className="flex items-center gap-3 px-1">
            <UserAvatar user={user} className="size-10" />
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold text-foreground">
                {getDisplayName(user)}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {user.email}
              </span>
            </span>
          </div>
        ) : (
          <div className="flex justify-center">
            <UserAvatar user={user} className="size-10" />
          </div>
        )}

        <div className={cn("mt-3 flex flex-col gap-1", collapsed && "items-center")}>
          <Link
            href="/"
            title={collapsed ? "Back to Site" : undefined}
            className={cn(
              "flex min-h-10 items-center gap-2.5 rounded-full px-3 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-accent/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
              collapsed && "justify-center px-0",
            )}
          >
            <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
            {!collapsed ? "Back to Site" : null}
          </Link>
          <button
            type="button"
            disabled={isSigningOut}
            onClick={() => void signOutAndRedirect()}
            title={collapsed ? "Sign out" : undefined}
            className={cn(
              "flex min-h-10 items-center gap-2.5 rounded-full px-3 text-sm font-medium text-destructive outline-none transition-colors hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
              collapsed && "justify-center px-0",
            )}
          >
            {isSigningOut ? (
              <LoaderCircle aria-hidden="true" className="size-4 shrink-0 animate-spin motion-reduce:animate-none" />
            ) : (
              <LogOut aria-hidden="true" className="size-4 shrink-0" />
            )}
            {!collapsed ? "Sign out" : null}
          </button>
          {!collapsed ? (
            <button
              type="button"
              onClick={() => {
                actions.resetDemoData();
                toast.success("Demo data reset to the seeded state");
              }}
              className="flex min-h-9 items-center gap-2.5 rounded-full px-3 text-xs font-medium text-muted-foreground/80 outline-none transition-colors hover:bg-accent/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw aria-hidden="true" className="size-3.5 shrink-0" />
              Reset demo data
            </button>
          ) : null}
        </div>
      </div>
    </aside>
  );
}

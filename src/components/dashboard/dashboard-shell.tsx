"use client";

import { useState, type ReactNode } from "react";

import type { DashboardSessionUser } from "@/lib/dashboard/auth-guard";
import { DataStoreProvider } from "@/lib/dashboard/data-store-provider";
import type { UserRole } from "@/lib/dashboard/types";

import { DashboardSidebar } from "./sidebar";
import { DashboardTopbar } from "./topbar";

/**
 * Shared role workspace shell: seeded data store + collapsible sidebar
 * (lg+) + sticky topbar with mobile drawer. Rendered by each role layout
 * after the server guard has authorized the session.
 */
export function DashboardShell({
  role,
  user,
  children,
}: {
  role: UserRole;
  user: DashboardSessionUser;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <DataStoreProvider>
      <div className="mx-auto flex min-h-dvh w-full max-w-[1600px] flex-1 gap-5 px-3 pb-10 sm:px-5 lg:px-8">
        <DashboardSidebar
          role={role}
          user={user}
          collapsed={collapsed}
          onToggleCollapsed={() => setCollapsed((value) => !value)}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <DashboardTopbar role={role} user={user} />
          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </div>
    </DataStoreProvider>
  );
}

import type { ReactNode } from "react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireDashboardRole } from "@/lib/dashboard/auth-guard";

export default async function ManagerDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireDashboardRole("manager", "/dashboard/manager");
  return (
    <DashboardShell role="manager" user={user}>
      {children}
    </DashboardShell>
  );
}

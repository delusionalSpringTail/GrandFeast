import type { ReactNode } from "react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireDashboardRole } from "@/lib/dashboard/auth-guard";

export default async function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireDashboardRole("admin", "/dashboard/admin");
  return (
    <DashboardShell role="admin" user={user}>
      {children}
    </DashboardShell>
  );
}

import type { ReactNode } from "react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireDashboardRole } from "@/lib/dashboard/auth-guard";

export default async function UserDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireDashboardRole("user", "/dashboard/user");
  return (
    <DashboardShell role="user" user={user}>
      {children}
    </DashboardShell>
  );
}

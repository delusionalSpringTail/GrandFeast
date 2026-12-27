import type { Metadata } from "next";

import { AdminManagers } from "@/components/dashboard/admin/managers";

export const metadata: Metadata = { title: "Manage Managers · GrandFeast" };

export default function Page() {
  return <AdminManagers />;
}

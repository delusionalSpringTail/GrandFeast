import type { Metadata } from "next";

import { AdminPackages } from "@/components/dashboard/admin/packages";

export const metadata: Metadata = { title: "Manage Packages · GrandFeast" };

export default function Page() {
  return <AdminPackages />;
}

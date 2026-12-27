import type { Metadata } from "next";

import { AdminOverview } from "@/components/dashboard/admin/overview";

export const metadata: Metadata = { title: "Admin Overview · GrandFeast" };

export default function Page() {
  return <AdminOverview />;
}

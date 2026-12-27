import type { Metadata } from "next";

import { AdminCategories } from "@/components/dashboard/admin/categories";

export const metadata: Metadata = { title: "Manage Categories · GrandFeast" };

export default function Page() {
  return <AdminCategories />;
}

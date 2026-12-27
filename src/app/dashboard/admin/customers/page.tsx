import type { Metadata } from "next";

import { AdminCustomers } from "@/components/dashboard/admin/customers";

export const metadata: Metadata = { title: "Manage Customers · GrandFeast" };

export default function Page() {
  return <AdminCustomers />;
}

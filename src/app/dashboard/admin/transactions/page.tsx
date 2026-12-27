import type { Metadata } from "next";

import { AdminTransactions } from "@/components/dashboard/admin/transactions";

export const metadata: Metadata = { title: "Transactions · GrandFeast" };

export default function Page() {
  return <AdminTransactions />;
}

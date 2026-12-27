import type { Metadata } from "next";

import { ManagerPayments } from "@/components/dashboard/manager/payments";

export const metadata: Metadata = { title: "Payment & Revenue Overview · GrandFeast" };

export default function Page() {
  return <ManagerPayments />;
}

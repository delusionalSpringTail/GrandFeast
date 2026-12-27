import type { Metadata } from "next";

import { ManagerEvents } from "@/components/dashboard/manager/events";

export const metadata: Metadata = { title: "Manage Confirmed Events · GrandFeast" };

export default function Page() {
  return <ManagerEvents />;
}

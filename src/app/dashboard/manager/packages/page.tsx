import type { Metadata } from "next";

import { ManagerPackages } from "@/components/dashboard/manager/packages";

export const metadata: Metadata = { title: "Manage Catering Packages · GrandFeast" };

export default function Page() {
  return <ManagerPackages />;
}

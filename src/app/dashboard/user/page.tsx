import type { Metadata } from "next";

import { UserOverview } from "@/components/dashboard/user/overview";

export const metadata: Metadata = { title: "Your Overview · GrandFeast" };

export default function Page() {
  return <UserOverview />;
}

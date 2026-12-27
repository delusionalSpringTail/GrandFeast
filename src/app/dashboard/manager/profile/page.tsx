import type { Metadata } from "next";

import { ManagerProfile } from "@/components/dashboard/manager/profile";

export const metadata: Metadata = { title: "Profile Management · GrandFeast" };

export default function Page() {
  return <ManagerProfile />;
}

import type { Metadata } from "next";

import { AccountProfile } from "@/components/dashboard/account/profile";

export const metadata: Metadata = { title: "Profile · GrandFeast" };

export default function Page() {
  return <AccountProfile role="admin" />;
}

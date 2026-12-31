import type { Metadata } from "next";

import { AccountSettings } from "@/components/dashboard/account/settings";

export const metadata: Metadata = { title: "Account settings · GrandFeast" };

export default function Page() {
  return <AccountSettings />;
}

import type { Metadata } from "next";

import { UserProfile } from "@/components/dashboard/user/profile";

export const metadata: Metadata = { title: "Profile Management · GrandFeast" };

export default function Page() {
  return <UserProfile />;
}

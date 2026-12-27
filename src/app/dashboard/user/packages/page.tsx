import type { Metadata } from "next";

import { UserPackages } from "@/components/dashboard/user/packages";

export const metadata: Metadata = {
  title: "Explore Catering Packages · GrandFeast",
};

export default function Page() {
  return <UserPackages />;
}

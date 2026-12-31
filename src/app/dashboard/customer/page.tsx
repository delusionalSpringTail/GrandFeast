import { redirect } from "next/navigation";

/** Canonical alias: assignment route /dashboard/customer -> customer workspace. */
export default function CustomerDashboardAliasPage() {
  redirect("/dashboard/user");
}

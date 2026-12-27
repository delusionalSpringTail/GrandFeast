import { redirect } from "next/navigation";

import { getDashboardSession } from "@/lib/dashboard/auth-guard";

/** Smart entry: send each signed-in user to their role workspace. */
export default async function DashboardPage() {
  const session = await getDashboardSession();
  if (!session) redirect("/login?callbackUrl=/dashboard");
  if (session.user.isBlocked) redirect("/login?error=blocked");
  redirect(`/dashboard/${session.user.role}`);
}

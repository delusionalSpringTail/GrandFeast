import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getAuth } from "@/lib/auth";

import { normalizeRole, type UserRole } from "./types";

/**
 * Server-only dashboard authorization. Real role checks live here (in
 * Server Component layouts), never in the Edge proxy. The proxy only
 * proves a session cookie exists; this guard proves who it belongs to.
 */

export interface DashboardSessionUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  phone?: string | null;
  role: UserRole;
  managerRequest: boolean;
  isBlocked: boolean;
}

export { normalizeRole };

/**
 * Current Better Auth session user, or null when signed out / the DB is
 * unreachable. Never throws — dashboards redirect instead of crashing.
 */
export async function getDashboardSession(): Promise<{
  user: DashboardSessionUser;
} | null> {
  try {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) return null;
    const user = session.user;
    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        phone: user.phone,
        role: normalizeRole(user.role),
        managerRequest: user.managerRequest === true,
        isBlocked: user.isBlocked === true,
      },
    };
  } catch {
    return null;
  }
}

/**
 * Guard for /dashboard/<role> layouts:
 *  - unauthenticated → /login?callbackUrl=<currentPath>
 *  - blocked         → /login?error=blocked
 *  - wrong role      → /dashboard/<actualRole>
 */
export async function requireDashboardRole(
  role: UserRole,
  currentPath: string,
): Promise<DashboardSessionUser> {
  const session = await getDashboardSession();
  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent(currentPath)}`);
  }
  const { user } = session;
  if (user.isBlocked) redirect("/login?error=blocked");
  if (user.role !== role) redirect(`/dashboard/${user.role}`);
  return user;
}

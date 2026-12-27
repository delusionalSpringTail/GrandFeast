"use server";

import { headers } from "next/headers";

import { BLOCKED_ACCOUNT_MESSAGE, getAuth } from "@/lib/auth";

export type RequestManagerRoleResult =
  | { ok: true; alreadyRequested: boolean }
  | { ok: false; error: string };

/**
 * Lets a signed-in regular user ask for manager access.
 *
 * Security rules:
 * - The user is resolved from the server-side session only — a
 *   client-supplied user id or role is never accepted or trusted.
 * - Blocked users and users who already hold admin/manager cannot
 *   request. Legacy docs without a role (or with the old "staff" value)
 *   count as regular users.
 * - Only `managerRequest` is written, via the internal adapter, because
 *   the field is `input: false` and cannot be set through the client
 *   update-user endpoint. Idempotent: requesting twice is a no-op.
 */
export async function requestManagerRole(): Promise<RequestManagerRoleResult> {
  try {
    const auth = await getAuth();
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    const user = session?.user;
    if (!user) {
      return { ok: false, error: "You need to sign in to do that." };
    }
    if (user.isBlocked === true) {
      return { ok: false, error: BLOCKED_ACCOUNT_MESSAGE };
    }

    const role: string = user.role ?? "user";
    if (role === "admin" || role === "manager") {
      return {
        ok: false,
        error: "Your account already has manager or admin access.",
      };
    }

    if (user.managerRequest === true) {
      return { ok: true, alreadyRequested: true };
    }

    const context = await auth.$context;
    await context.internalAdapter.updateUser(user.id, {
      managerRequest: true,
    });

    return { ok: true, alreadyRequested: false };
  } catch (err) {
    console.error("requestManagerRole failed:", err);
    return {
      ok: false,
      error: "Could not send your request. Please try again.",
    };
  }
}

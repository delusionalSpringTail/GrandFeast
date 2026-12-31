import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, jwtClient } from "better-auth/client/plugins";
import type { Auth } from "./auth";

export const authClient = createAuthClient({
  // jwtClient enables authClient.token() for Express API calls (Challenge 2).
  plugins: [inferAdditionalFields<Auth>(), jwtClient()],
});

export const { signIn, signUp, useSession, signOut, updateUser } = authClient;

/**
 * Inferred client session/user types. `useSession()` data exposes the
 * additional fields typed: `role`, `phone`, `managerRequest`, `isBlocked`.
 * The `Auth` import above is type-only, so no server code or secrets are
 * bundled into the client.
 */
export type Session = typeof authClient.$Infer.Session;
export type User = Session["user"];
export type { UserRole } from "./auth";

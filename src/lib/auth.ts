import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { MongoClient, ObjectId } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";

/**
 * GrandFeast user roles. `role` is `input: false` in the config below, so
 * clients can never set it at sign-up or via update-user — everyone starts
 * as "user" and admins/managers are promoted directly in the database.
 */
export type UserRole = "user" | "admin" | "manager";

export const BLOCKED_ACCOUNT_MESSAGE =
  "Your account has been blocked. Please contact support.";

/**
 * International-friendly phone validation: optional leading `+`, digits,
 * spaces, hyphens and parentheses, 7–20 characters after trimming.
 * Empty input is treated as "no phone" (stored as null) so optional
 * sign-up / clearing the field keeps working. Implemented as a Standard
 * Schema validator, which Better Auth runs on sign-up and update-user
 * input (see parseInputData in better-auth's db/schema).
 */
const phoneValidator = {
  "~standard": {
    version: 1 as const,
    vendor: "grandfeast",
    validate(value: unknown) {
      if (value === null || value === undefined) return { value: null };
      if (typeof value !== "string") {
        return { issues: [{ message: "Phone must be a string." }] };
      }
      const phone = value.trim();
      if (phone === "") return { value: null };
      const digitCount = phone.replace(/\D/g, "").length;
      if (
        phone.length < 7 ||
        phone.length > 20 ||
        digitCount < 7 ||
        !/^\+?[0-9\s\-()]+$/.test(phone)
      ) {
        return {
          issues: [
            {
              message:
                "Enter a valid phone number (digits, spaces, hyphens, optional leading +).",
            },
          ],
        };
      }
      return { value: phone };
    },
  },
};

function createAuth(client: MongoClient) {
  const db = client.db("grandFeast");

  return betterAuth({
    database: mongodbAdapter(db, {
      client,
    }),
    user: {
      additionalFields: {
        role: {
          type: ["user", "admin", "manager"],
          required: false,
          defaultValue: "user",
          // Never client-settable: sign-up always lands on "user",
          // update-user with a role is rejected, OAuth profiles are
          // stripped of input:false fields.
          input: false,
        },
        phone: {
          type: "string",
          required: false,
          input: true,
          validator: {
            input: phoneValidator,
          },
        },
        managerRequest: {
          type: "boolean",
          required: false,
          defaultValue: false,
          // Flipped only by the requestManagerRole server action.
          input: false,
        },
        isBlocked: {
          type: "boolean",
          required: false,
          defaultValue: false,
          // Toggled only by an admin / directly in the database.
          input: false,
        },
      },
    },
    databaseHooks: {
      session: {
        create: {
          // Blocked users must not get a new session (email/password,
          // social, or any other flow that creates one). Throwing an
          // APIError aborts session creation and surfaces this message
          // to the sign-in caller instead of a generic failure.
          before: async (session, context) => {
            let user: { isBlocked?: unknown } & Record<string, unknown> | null =
              null;

            if (context) {
              user = await context.context.internalAdapter.findUserById(
                session.userId,
              );
            } else if (ObjectId.isValid(session.userId)) {
              // Outside an endpoint context (rare): read the user row
              // directly so the check still fails closed.
              user = await db
                .collection("user")
                .findOne(
                  { _id: new ObjectId(session.userId) },
                  { projection: { isBlocked: 1 } },
                );
            }

            if (user?.isBlocked === true) {
              throw new APIError("FORBIDDEN", {
                message: BLOCKED_ACCOUNT_MESSAGE,
              });
            }
          },
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      autoSignIn: false,
    },
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID as string,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      },
    },
    plugins: [jwt()],
    session: {
      // Cookie cache is intentionally OFF. The previous 7-day JWT cache
      // meant get-session served stale user data, so blocking a user or
      // flipping managerRequest would not take effect until the cache
      // expired. Without it, every get-session reads the database and
      // isBlocked / role / managerRequest changes apply immediately.
      // Trade-off: one extra DB read per session check. If that ever
      // hurts, re-enable with a short maxAge (e.g. 60s), not days.
      cookieCache: {
        enabled: false,
      },
    },
  });
}

const globalForAuth = globalThis as typeof globalThis & {
  __trimlyAuthPromise?: Promise<ReturnType<typeof createAuth>>;
};

export function getAuth() {
  globalForAuth.__trimlyAuthPromise ??= (async () => {
    const client = new MongoClient(process.env.MONGODB_URI as string, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });

    try {
      // The first connect must succeed. If it fails, throw the client
      // away so the next request retries with a fresh one, instead of
      // reusing a dead client ("Topology is closed") forever.
      await client.connect();
      return createAuth(client);
    } catch (err) {
      globalForAuth.__trimlyAuthPromise = undefined;
      await client.close().catch(() => {});
      throw err;
    }
  })();

  return globalForAuth.__trimlyAuthPromise;
}

export type Auth = Awaited<ReturnType<typeof getAuth>>;

/** Inferred session shape: `{ session, user }` with additional fields. */
export type Session = Auth["$Infer"]["Session"];
/** Inferred user shape, including role / phone / managerRequest / isBlocked. */
export type User = Session["user"];

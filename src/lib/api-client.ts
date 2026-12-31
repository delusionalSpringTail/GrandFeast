import { authClient } from "./auth-client";

/**
 * GrandFeast API client for the Express server (grandfeast-server).
 * Server envelope: { success, message, data, meta? }.
 * Authenticated calls attach a Better Auth JWT (Challenge 2) fetched from
 * /api/auth/token and verified by Express against the JWKS endpoint.
 */

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000"
).replace(/\/$/, "");

export interface ApiMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: ApiMeta;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/* ---- Shared API shapes (mirror grandfeast-server responses) ---- */

export interface ApiCategory {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  imageUrl?: string;
  packageCount?: number;
}

export interface ApiMenuItem {
  name: string;
  category: "Starter" | "Main" | "Dessert" | "Drink" | "Side";
  description?: string;
  dietaryTag?: string;
  imageUrl?: string;
}

export interface ApiManager {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  image?: string;
  businessName?: string;
  businessDescription?: string;
  businessAddress?: string;
  businessPhone?: string;
  businessEmail?: string;
  coverImage?: string;
}

export interface ApiPackage {
  id: string;
  managerId: string;
  categoryId: string;
  name: string;
  description?: string;
  pricePerGuest: number;
  minGuests: number;
  maxGuests: number;
  visible: boolean;
  featured?: boolean;
  imageUrl?: string;
  dietaryTags?: string[];
  menuItems: ApiMenuItem[];
  manager?: ApiManager | null;
  category?: ApiCategory | null;
  createdAt?: string;
}

export interface ApiReview {
  id: string;
  rating: number;
  comment: string;
  packageId?: string;
  packageName?: string;
  customer?: { id?: string; name: string; image?: string };
  createdAt?: string;
}

export interface ApiBooking {
  id: string;
  ref?: string;
  status: string;
  paymentStatus?: string;
  totalAmount: number;
  guestCount: number;
  eventDate: string;
  eventTime?: string;
  venue: string;
  eventType?: string;
  notes?: string;
  packageId: string;
  managerId?: string;
  snapshot?: {
    packageName?: string;
    pricePerGuest?: number;
    menuItems?: ApiMenuItem[];
    manager?: ApiManager | null;
  };
}

/* ---- Token handling (browser only) ---- */

let cachedToken: { value: string; at: number } | null = null;
const TOKEN_TTL_MS = 10 * 60 * 1000; // JWT default lifetime is 15 minutes.

export async function getAuthToken(): Promise<string | null> {
  if (cachedToken && Date.now() - cachedToken.at < TOKEN_TTL_MS) {
    return cachedToken.value;
  }
  try {
    const { data, error } = await authClient.token();
    if (error || !data?.token) return null;
    cachedToken = { value: data.token, at: Date.now() };
    return data.token;
  } catch {
    return null;
  }
}

export function clearAuthToken() {
  cachedToken = null;
}

type QueryValue = string | number | boolean | undefined | null;

function buildUrl(path: string, query?: Record<string, QueryValue>) {
  const url = new URL(`${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

async function parseEnvelope<T>(res: Response): Promise<ApiEnvelope<T>> {
  let body: Partial<ApiEnvelope<T>> | null = null;
  try {
    body = (await res.json()) as Partial<ApiEnvelope<T>>;
  } catch {
    /* non-JSON response */
  }
  if (!res.ok || body?.success === false) {
    throw new ApiError(
      res.status,
      body?.message ?? `Request failed (${res.status})`,
    );
  }
  return body as ApiEnvelope<T>;
}

export interface ApiFetchOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** Attach the Better Auth JWT. Default true. */
  auth?: boolean;
}

/** Authenticated browser fetch. Throws ApiError with the server message. */
export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<ApiEnvelope<T>> {
  const { method = "GET", body, query, auth = true } = options;

  const doFetch = async (token: string | null) =>
    fetch(buildUrl(path, query), {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

  let token = auth ? await getAuthToken() : null;
  let res: Response;
  try {
    res = await doFetch(token);
  } catch {
    throw new ApiError(0, "Could not reach the GrandFeast server. Please try again.");
  }

  // One retry with a fresh token if the cached one expired server-side.
  if (res.status === 401 && auth && token) {
    clearAuthToken();
    token = await getAuthToken();
    if (token) res = await doFetch(token);
  }

  try {
    return await parseEnvelope<T>(res);
  } catch (err) {
    if (
      err instanceof ApiError &&
      err.status === 403 &&
      /blocked/i.test(err.message) &&
      typeof window !== "undefined" &&
      !window.location.pathname.startsWith("/login")
    ) {
      // Hard redirect: clears any stale session state for blocked users.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/login?blocked=1";
    }
    throw err;
  }
}

/**
 * Public server-component fetch: no token, cached briefly, and returns
 * null instead of throwing so pages render gracefully when the API is down.
 */
export async function publicApiFetch<T>(
  path: string,
  query?: Record<string, QueryValue>,
  revalidate = 60,
): Promise<ApiEnvelope<T> | null> {
  try {
    const res = await fetch(buildUrl(path, query), {
      next: { revalidate },
      signal: AbortSignal.timeout(8000),
    });
    return await parseEnvelope<T>(res);
  } catch {
    return null;
  }
}

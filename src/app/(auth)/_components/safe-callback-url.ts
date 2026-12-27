/**
 * Only allow internal relative paths as post-auth destinations, so a crafted
 * `?callbackUrl=https://evil.example` can never bounce users off-site.
 */
export function safeCallbackUrl(value: string | null | undefined): string {
  if (!value) return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  if (value.includes("\\")) return "/";
  return value;
}

/** Build an auth-page link that preserves a safe callbackUrl. */
export function authHref(path: "/login" | "/register", callbackUrl: string): string {
  if (callbackUrl === "/") return path;
  return `${path}?callbackUrl=${encodeURIComponent(callbackUrl)}`;
}

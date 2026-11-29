// From MZauron/playdate src/lib/auth/session-cookie-options.ts @ eeb9dd8 (Secure is decided from the request, not a configured site URL).
import type { CookieOptions } from "@supabase/ssr";

/**
 * Cookies are Secure when the visitor reached the site over https (Railway sets `x-forwarded-proto`): staging and production.
 * A local build on http://localhost or a phone on the Wi-Fi cannot keep Secure cookies in every browser, so they are not asked to.
 */
export function secureRequest(headers: { get(name: string): string | null }): boolean {
  return headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https";
}

/** Session cookies are never readable by scripts. */
export function sessionCookieOptions(options: CookieOptions, secure: boolean): CookieOptions {
  return { ...options, httpOnly: true, sameSite: "lax", secure, path: "/" };
}

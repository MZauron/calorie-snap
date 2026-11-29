// From MZauron/playdate src/lib/auth/session-cookie-options.test.ts @ eeb9dd8
import { describe, expect, it } from "vitest";
import { secureRequest, sessionCookieOptions } from "./session-cookie-options";

describe("sessionCookieOptions", () => {
  it("never lets scripts read the session, and keeps it to this site", () => {
    const options = sessionCookieOptions({ httpOnly: false, sameSite: "none", maxAge: 400 }, false);
    expect(options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/", maxAge: 400 });
  });
  it("is Secure when asked", () => {
    expect(sessionCookieOptions({}, true).secure).toBe(true);
    expect(sessionCookieOptions({}, false).secure).toBe(false);
  });
});

describe("secureRequest", () => {
  const headers = (proto?: string) => ({ get: (name: string) => (name === "x-forwarded-proto" ? (proto ?? null) : null) });
  it("is true only for a visitor who came over https", () => {
    expect(secureRequest(headers("https"))).toBe(true);
    expect(secureRequest(headers("https, http"))).toBe(true);
    expect(secureRequest(headers("http"))).toBe(false);
    expect(secureRequest(headers())).toBe(false);
  });
});

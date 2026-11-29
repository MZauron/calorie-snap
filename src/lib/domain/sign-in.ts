// From MZauron/playdate src/lib/domain/sign-in.ts @ eeb9dd8 (email codes instead of text messages, Q1 default).
// The two steps of sign-in: ask for a code, then check it. Pure apart from the ports passed in, so it is tested without Supabase.
import { z } from "zod";
import { parseCode } from "@/lib/auth/code-input";
import type { CodeLog } from "@/lib/auth/code-log";
import { decideLoginCode } from "@/lib/auth/login-code-limit";
import { createRateLimiter, type RateLimiter } from "@/platform/rate-limit";

export type SignInErrorCode = "INVALID_EMAIL" | "INVALID_CODE" | "RESEND_TOO_SOON" | "TOO_MANY_CODES" | "TOO_MANY_REQUESTS" | "SEND_FAILED" | "CODE_REJECTED";
export type SignInFailure = { ok: false; code: SignInErrorCode; retryAfterSeconds?: number };

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

/** The address as typed, trimmed and lower-cased; null when it is not an email address. */
export function parseEmail(input: string): string | null {
  const result = email.safeParse(input);
  return result.success ? result.data : null;
}

export type SendCodeDeps = {
  /** Asks the identity service to email a code to this address. */
  sendCode(email: string): Promise<boolean>;
  codeLog: CodeLog;
  /** Tries per visitor address. */
  addressLimiter: RateLimiter;
  nowMs: number;
};

export async function requestCode(deps: SendCodeDeps, input: { email: string; address: string }): Promise<{ ok: true; email: string } | SignInFailure> {
  const to = parseEmail(input.email);
  if (!to) return { ok: false, code: "INVALID_EMAIL" };

  const address = deps.addressLimiter.hit(input.address);
  if (!address.ok) return { ok: false, code: "TOO_MANY_REQUESTS", retryAfterSeconds: address.retryAfterSeconds };

  const decision = decideLoginCode(deps.codeLog.sentAt(to, deps.nowMs), deps.nowMs);
  if (!decision.ok) return { ok: false, code: decision.code, retryAfterSeconds: decision.retryAfterSeconds };

  if (!(await deps.sendCode(to))) return { ok: false, code: "SEND_FAILED" };
  deps.codeLog.record(to, deps.nowMs);
  return { ok: true, email: to };
}

export type VerifyDeps = {
  /** Checks the code with the identity service; true when it signed the person in (the caller's client sets the session cookies). */
  verifyCode(email: string, code: string): Promise<boolean>;
  /** Tries per email address, so a six-digit code cannot be guessed. */
  attemptLimiter: RateLimiter;
};

export async function checkCode(deps: VerifyDeps, input: { email: string; code: string }): Promise<{ ok: true } | SignInFailure> {
  const to = parseEmail(input.email);
  const code = parseCode(input.code);
  if (!to) return { ok: false, code: "INVALID_EMAIL" };
  if (!code) return { ok: false, code: "INVALID_CODE" };

  const attempt = deps.attemptLimiter.hit(to);
  if (!attempt.ok) return { ok: false, code: "TOO_MANY_REQUESTS", retryAfterSeconds: attempt.retryAfterSeconds };

  return (await deps.verifyCode(to, code)) ? { ok: true } : { ok: false, code: "CODE_REJECTED" };
}

/** In-process limiters for the real actions: 20 codes per address per hour; 8 code tries per email per 15 minutes. */
export const addressLimiter = createRateLimiter({ max: 20, windowMs: 60 * 60 * 1000 });
export const attemptLimiter = createRateLimiter({ max: 8, windowMs: 15 * 60 * 1000 });

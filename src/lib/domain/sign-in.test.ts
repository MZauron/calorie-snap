// From MZauron/playdate src/lib/domain/sign-in.test.ts @ eeb9dd8 (email codes instead of text messages).
import { describe, expect, it, vi } from "vitest";
import { createCodeLog } from "@/lib/auth/code-log";
import { createRateLimiter } from "@/platform/rate-limit";
import { checkCode, requestCode, type SendCodeDeps, type VerifyDeps } from "./sign-in";

function deps(overrides: Partial<SendCodeDeps> = {}) {
  const sendCode = vi.fn<SendCodeDeps["sendCode"]>(async () => true);
  const base: SendCodeDeps = { sendCode, codeLog: createCodeLog(), addressLimiter: createRateLimiter({ max: 20, windowMs: 3_600_000 }), nowMs: 1_000_000, ...overrides };
  return { base, sendCode };
}
const ask = (d: SendCodeDeps, email = "alex@example.test", address = "1.2.3.4") => requestCode(d, { email, address });

describe("requestCode", () => {
  it("sends a code to the address, trimmed and lower-cased", async () => {
    const { base, sendCode } = deps();
    expect(await ask(base, "  Alex@Example.test ")).toEqual({ ok: true, email: "alex@example.test" });
    expect(sendCode).toHaveBeenCalledExactlyOnceWith("alex@example.test");
  });
  it("refuses something that is not an email address, sending nothing", async () => {
    const { base, sendCode } = deps();
    for (const input of ["", "alex", "alex@", "a b@example.test"]) expect(await ask(base, input), input).toEqual({ ok: false, code: "INVALID_EMAIL" });
    expect(sendCode).not.toHaveBeenCalled();
  });
  it("makes a person wait 60 seconds for another code, whatever the case of the address", async () => {
    const { base } = deps();
    await ask(base);
    const again = await ask({ ...base, nowMs: base.nowMs + 20_000 }, "ALEX@example.test");
    expect(again).toEqual({ ok: false, code: "RESEND_TOO_SOON", retryAfterSeconds: 40 });
    expect((await ask({ ...base, nowMs: base.nowMs + 61_000 })).ok).toBe(true);
  });
  it("allows five codes an hour per address", async () => {
    const { base } = deps();
    for (let i = 0; i < 5; i++) expect((await ask({ ...base, nowMs: base.nowMs + i * 61_000 })).ok, `code ${i + 1}`).toBe(true);
    expect(await ask({ ...base, nowMs: base.nowMs + 5 * 61_000 })).toMatchObject({ ok: false, code: "TOO_MANY_CODES" });
  });
  it("limits one visitor, whatever addresses they try", async () => {
    const { base } = deps({ addressLimiter: createRateLimiter({ max: 2, windowMs: 3_600_000, now: () => 0 }) });
    expect((await ask(base, "a@example.test")).ok).toBe(true);
    expect((await ask(base, "b@example.test")).ok).toBe(true);
    expect(await ask(base, "c@example.test")).toMatchObject({ ok: false, code: "TOO_MANY_REQUESTS" });
    expect((await ask(base, "c@example.test", "5.6.7.8")).ok).toBe(true);
  });
  it("does not count a code that was not sent", async () => {
    const { base } = deps({ sendCode: vi.fn(async () => false) });
    expect(await ask(base)).toEqual({ ok: false, code: "SEND_FAILED" });
    expect(base.codeLog.sentAt("alex@example.test", base.nowMs)).toEqual([]);
  });
});

describe("checkCode", () => {
  const make = (ok: boolean) => ({
    verifyCode: vi.fn<VerifyDeps["verifyCode"]>(async () => ok),
    attemptLimiter: createRateLimiter({ max: 3, windowMs: 900_000, now: () => 0 }),
  });
  it("checks a six-digit code for the address", async () => {
    const d = make(true);
    expect(await checkCode(d, { email: "Alex@example.test", code: "123 456" })).toEqual({ ok: true });
    expect(d.verifyCode).toHaveBeenCalledExactlyOnceWith("alex@example.test", "123456");
  });
  it("asks for a full code before it asks the identity service", async () => {
    const d = make(true);
    expect(await checkCode(d, { email: "alex@example.test", code: "12345" })).toEqual({ ok: false, code: "INVALID_CODE" });
    expect(d.verifyCode).not.toHaveBeenCalled();
  });
  it("says so when the code is wrong", async () => {
    expect(await checkCode(make(false), { email: "alex@example.test", code: "000000" })).toEqual({ ok: false, code: "CODE_REJECTED" });
  });
  it("stops guessing after a few tries on one address", async () => {
    const d = make(false);
    for (let i = 0; i < 3; i++) await checkCode(d, { email: "alex@example.test", code: "000000" });
    expect(await checkCode(d, { email: "alex@example.test", code: "000001" })).toMatchObject({ ok: false, code: "TOO_MANY_REQUESTS" });
    expect(d.verifyCode).toHaveBeenCalledTimes(3);
    expect(await checkCode(d, { email: "bea@example.test", code: "000000" })).toEqual({ ok: false, code: "CODE_REJECTED" });
  });
});

"use server";
// From MZauron/playdate src/app/(auth)/sign-in/actions.ts @ eeb9dd8 (email codes, Q1 default).

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createCodeLog } from "@/lib/auth/code-log";
import { sessionClient } from "@/lib/auth/supabase-server";
import * as profiles from "@/lib/db/profiles";
import { ensureProfile } from "@/lib/domain/profile";
import { addressLimiter, attemptLimiter, checkCode, requestCode, type SignInFailure } from "@/lib/domain/sign-in";
import { enCA } from "@/lib/i18n/en-CA";
import { clientAddress } from "@/platform/rate-limit";

export type SignInState =
  | { step: "email"; error?: string; emailInput?: string }
  | { step: "code"; email: string; sentAt: number; error?: string };

const codeLog = createCodeLog();

/** A failed try keeps the time the last code was sent, so the resend countdown does not start over. */
const sentAtOf = (state: SignInState) => (state.step === "code" ? state.sentAt : 0);

function message(failure: SignInFailure): string {
  const errors = enCA.signIn.errors;
  if (failure.code === "RESEND_TOO_SOON") return errors.RESEND_TOO_SOON(failure.retryAfterSeconds ?? 60);
  return errors[failure.code];
}

/** One action for both steps; `intent` says which: send, resend, verify or restart. Only the email, code and time zone are read. */
export async function signInAction(previous: SignInState, form: FormData): Promise<SignInState> {
  const intent = String(form.get("intent") ?? "");
  const supabase = await sessionClient();

  if (intent === "restart") return { step: "email" };

  if (intent === "send" || intent === "resend") {
    const email = String(form.get("email") ?? "");
    const result = await requestCode(
      {
        sendCode: async (to) => {
          const { error } = await supabase.auth.signInWithOtp({ email: to });
          // Never the address (CLAUDE.md "Logging").
          if (error) console.error(`[sign-in] SEND_FAILED status=${error.status ?? "?"} code=${error.code ?? "?"}`);
          return !error;
        },
        codeLog,
        addressLimiter,
        nowMs: Date.now(),
      },
      { email, address: clientAddress(await headers()) },
    );
    if (result.ok) return { step: "code", email: result.email, sentAt: Date.now() };
    if (intent === "resend") return { step: "code", email, sentAt: sentAtOf(previous), error: message(result) };
    return { step: "email", emailInput: email, error: message(result) };
  }

  if (intent === "verify") {
    const email = String(form.get("email") ?? "");
    let userId: string | null = null;
    const result = await checkCode(
      {
        verifyCode: async (to, code) => {
          const { data, error } = await supabase.auth.verifyOtp({ email: to, token: code, type: "email" });
          userId = data.user?.id ?? null;
          return !error && userId !== null;
        },
        attemptLimiter,
      },
      { email, code: String(form.get("code") ?? "") },
    );
    if (!result.ok) return { step: "code", email, sentAt: sentAtOf(previous), error: message(result) };
    // The id comes from the identity service's answer, never from the form. First sign-in → Start (once); a return → Today.
    const { created } = await ensureProfile(profiles, userId!, String(form.get("timezone") ?? ""));
    redirect(created ? "/start" : "/today");
  }

  return { step: "email", error: enCA.somethingWentWrong };
}

"use client";
// From MZauron/playdate src/app/(auth)/sign-in/SignInForm.tsx @ eeb9dd8 (email codes; plain elements until T06).

import { useActionState, useEffect, useState } from "react";
import { RESEND_SECONDS } from "@/lib/auth/code-input";
import { enCA } from "@/lib/i18n/en-CA";
import { signInAction, type SignInState } from "./actions";

const input = "h-button w-full rounded-button border border-line bg-card px-4 text-body";
const main = "h-button rounded-button bg-primary font-semibold text-white disabled:opacity-60";
const secondary = "h-button rounded-button border border-line bg-card font-semibold disabled:opacity-60";

export function SignInForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(signInAction, { step: "email" });
  return state.step === "email" ? (
    <EmailStep state={state} action={action} pending={pending} />
  ) : (
    <CodeStep key={state.sentAt} state={state} action={action} pending={pending} />
  );
}

type StepProps<S extends SignInState> = { state: S; action: (form: FormData) => void; pending: boolean };

function ErrorLine({ id, error }: { id: string; error?: string }) {
  return error ? (
    <p id={id} role="alert" className="text-label text-over-text">
      {error}
    </p>
  ) : null;
}

function EmailStep({ state, action, pending }: StepProps<Extract<SignInState, { step: "email" }>>) {
  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.signIn.title}</h1>
      <p className="text-muted">{enCA.signIn.intro}</p>
      <input type="hidden" name="intent" value="send" />
      <label htmlFor="email" className="text-label font-semibold text-muted">
        {enCA.signIn.emailLabel}
      </label>
      <input
        id="email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder={enCA.signIn.emailPlaceholder}
        defaultValue={state.emailInput}
        aria-invalid={state.error ? true : undefined}
        aria-describedby={state.error ? "email-error" : undefined}
        required
        className={input}
      />
      <ErrorLine id="email-error" error={state.error} />
      <button type="submit" disabled={pending} className={main}>
        {enCA.signIn.sendCode}
      </button>
    </form>
  );
}

function CodeStep({ state, action, pending }: StepProps<Extract<SignInState, { step: "code" }>>) {
  const [secondsLeft, setSecondsLeft] = useState(state.sentAt ? RESEND_SECONDS : 0);
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  // The browser's zone goes with the code: the profile stores it so a meal's day is the person's day.
  const verify = (form: FormData) => {
    form.set("timezone", Intl.DateTimeFormat().resolvedOptions().timeZone ?? "");
    action(form);
  };

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.signIn.codeTitle}</h1>
      <form action={verify} className="flex flex-col gap-4">
        <input type="hidden" name="intent" value="verify" />
        <input type="hidden" name="email" value={state.email} />
        <p id="code-hint" className="text-muted">
          {enCA.signIn.codeSent(state.email)}
        </p>
        <label htmlFor="code" className="text-label font-semibold text-muted">
          {enCA.signIn.codeLabel}
        </label>
        <input
          id="code"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          autoFocus
          required
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "code-hint code-error" : "code-hint"}
          className={input}
        />
        <ErrorLine id="code-error" error={state.error} />
        <button type="submit" disabled={pending} className={main}>
          {enCA.signIn.submitCode}
        </button>
      </form>
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="email" value={state.email} />
        <button type="submit" name="intent" value="resend" disabled={pending || secondsLeft > 0} className={secondary}>
          {secondsLeft > 0 ? enCA.signIn.resendIn(secondsLeft) : enCA.signIn.resend}
        </button>
        <button type="submit" name="intent" value="restart" disabled={pending} className={secondary}>
          {enCA.signIn.otherEmail}
        </button>
      </form>
    </div>
  );
}

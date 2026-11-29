"use client";

import Link from "next/link";
import { useActionState } from "react";
import { enCA } from "@/lib/i18n/en-CA";
import { confirmEligibilityAction, type StartState } from "./actions";

export function StartForm({ confirmed }: { confirmed: boolean }) {
  const [state, action, pending] = useActionState<StartState, FormData>(confirmEligibilityAction, {});
  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <label className="flex min-h-touch items-start gap-3 text-body">
        <input
          type="checkbox"
          name="eligible"
          defaultChecked={confirmed}
          required
          aria-describedby={state.error ? "eligible-error" : undefined}
          className="mt-0.5 h-6 w-6 shrink-0 accent-primary"
        />
        <span>{enCA.start.eligibility}</span>
      </label>
      {state.error ? (
        <p id="eligible-error" role="alert" className="text-label text-over-text">
          {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="h-button rounded-button bg-primary font-semibold text-white disabled:opacity-60">
        {enCA.start.continue}
      </button>
      <Link href="/profile" className="flex min-h-touch items-center justify-center font-semibold text-muted">
        {enCA.start.skip}
      </Link>
    </form>
  );
}

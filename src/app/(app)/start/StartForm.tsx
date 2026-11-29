"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/Button";
import { enCA } from "@/lib/i18n/en-CA";
import { confirmEligibilityAction, type StartState } from "./actions";

/** The bottom of Start: the eligibility tick (CS-01), Continue / Save my list, Just looking?, Skip for now. */
export function StartForm({ confirmed, hasFoods }: { confirmed: boolean; hasFoods: boolean }) {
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
      <Button type="submit" variant="main" fullWidth disabled={pending}>
        {hasFoods ? enCA.start.saveList : enCA.start.continue}
      </Button>
      <Link
        href="/demo"
        className="flex min-h-button items-center justify-center rounded-button border border-dashed border-muted px-4 text-center font-semibold text-ink"
      >
        {enCA.start.justLooking}
      </Link>
      <Link href="/profile" className="flex min-h-touch items-center justify-center font-semibold text-muted">
        {enCA.start.skip}
      </Link>
    </form>
  );
}

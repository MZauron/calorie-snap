"use client";

import { useActionState } from "react";
import { Button } from "@/components/Button";
import { enCA } from "@/lib/i18n/en-CA";
import { saveCheckInAction, type CheckInState } from "./actions";

const t = enCA.progress;

/** CS-13: today's weight, one a day (a second replaces the first). Never required. */
export function CheckInForm() {
  const [state, action, pending] = useActionState<CheckInState, FormData>(saveCheckInAction, { round: 0 });
  return (
    <form key={state.round} action={action} noValidate className="flex flex-col gap-2">
      <label htmlFor="weightKg" className="text-label font-semibold text-muted">
        {t.weightToday}
      </label>
      <div className="flex gap-2">
        <div className="flex h-button min-w-0 flex-1 items-center rounded-button border border-line bg-card pr-3 focus-within:ring-2 focus-within:ring-primary">
          <input
            id="weightKg"
            name="weightKg"
            inputMode="decimal"
            autoComplete="off"
            maxLength={6}
            aria-invalid={state.error ? true : undefined}
            aria-describedby={state.error ? "checkin-error" : undefined}
            className="h-full min-w-0 flex-1 rounded-button bg-transparent px-4 outline-none"
          />
          <span className="text-muted">kg</span>
        </div>
        <Button type="submit" variant="main" disabled={pending}>
          {t.save}
        </Button>
      </div>
      {state.error ? (
        <p id="checkin-error" role="alert" className="text-label text-over-text">
          {state.error}
        </p>
      ) : state.saved ? (
        <p role="status" className="text-label font-semibold text-primary">
          {t.checkInSaved}
        </p>
      ) : null}
    </form>
  );
}

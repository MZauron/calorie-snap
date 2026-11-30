"use client";
// From MZauron/playdate src/app/privacy/DeleteAccountButton.tsx @ eeb9dd8 (a native dialog, which keeps the focus inside).

import { useActionState, useRef } from "react";
import { Button } from "@/components/Button";
import { enCA } from "@/lib/i18n/en-CA";
import { forgetInstallHint } from "@/lib/pwa/install-hint";
import { forgetShownIdeas } from "../today/shown-ideas";
import { deleteAccountAction, type DeleteAccountState } from "./account-actions";

const t = enCA.yourData;

function forgetOnThisDevice() {
  forgetShownIdeas();
  forgetInstallHint();
}

/** Delete my account asks first: Keep my account comes first and has the focus; Escape keeps it too. */
export function DeleteAccount() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState<DeleteAccountState, FormData>(async () => {
    const result = await deleteAccountAction();
    dialog.current?.close(); // only when it failed: otherwise the action has gone to sign-in
    return result;
  }, {});

  return (
    <>
      <Button fullWidth onClick={() => dialog.current?.showModal()}>
        {t.deleteButton}
      </Button>
      {state?.error ? (
        <p role="alert" className="text-label text-over-text">
          {state.error}
        </p>
      ) : null}
      <dialog
        ref={dialog}
        aria-labelledby="delete-title"
        aria-describedby="delete-note"
        onCancel={(e) => pending && e.preventDefault()}
        className="m-auto w-[calc(100%-2.5rem)] max-w-sm rounded-card bg-card p-5 text-ink backdrop:bg-ink/40"
      >
        <form action={action} onSubmit={forgetOnThisDevice} className="flex flex-col gap-3">
          <h2 id="delete-title" className="font-title text-xl font-bold">
            {t.deleteAsk}
          </h2>
          <p id="delete-note" className="text-muted">
            {t.deleteAskNote}
          </p>
          <Button variant="main" fullWidth autoFocus disabled={pending} onClick={() => dialog.current?.close()}>
            {t.keep}
          </Button>
          <Button type="submit" fullWidth disabled={pending}>
            {pending ? t.deleting : t.deleteConfirm}
          </Button>
        </form>
      </dialog>
    </>
  );
}

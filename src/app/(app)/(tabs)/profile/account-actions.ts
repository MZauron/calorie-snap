"use server";
// From MZauron/playdate src/app/privacy/actions.ts @ eeb9dd8

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { sessionClient } from "@/lib/auth/supabase-server";
import { deleteAccount } from "@/lib/db/accounts";
import { enCA } from "@/lib/i18n/en-CA";

export type DeleteAccountState = { error?: string };

/**
 * Delete my account (T22): the signed-in person's own account, whatever the form says; then this device is signed out. Unlike
 * other changes it works while the simulated example is showing (requireUser): the example never stands in the way of leaving.
 */
export async function deleteAccountAction(): Promise<DeleteAccountState> {
  const user = await requireUser();
  if (!(await deleteAccount(user.id))) {
    console.error(`[account] delete failed id=${user.id}`);
    return { error: enCA.yourData.deleteFailed };
  }
  console.info("[account] deleted");
  await (await sessionClient()).auth.signOut({ scope: "local" }); // the session is already void; this clears its cookies
  redirect("/sign-in?deleted=1");
}

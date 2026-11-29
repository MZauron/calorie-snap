"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import * as profiles from "@/lib/db/profiles";
import { confirmEligibility } from "@/lib/domain/profile";
import { enCA } from "@/lib/i18n/en-CA";

export type StartState = { error?: string };

/** Continue on Start (CS-01). Only the tick is read from the form: whose profile it is comes from the session. */
export async function confirmEligibilityAction(_previous: StartState, form: FormData): Promise<StartState> {
  const user = await requireUser();
  const decision = await confirmEligibility(profiles, user.id, form.get("eligible") === "on", new Date());
  if (!decision.ok) return { error: enCA.errors[decision.errors[0]!.code] };
  redirect("/profile");
}

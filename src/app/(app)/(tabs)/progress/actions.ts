"use server";

import { revalidatePath } from "next/cache";
import { requireEditableUser } from "@/lib/auth/require-user";
import { getProfile } from "@/lib/db/profiles";
import * as weighIns from "@/lib/db/weigh-ins";
import { recordCheckIn } from "@/lib/domain/check-ins";
import { enCA } from "@/lib/i18n/en-CA";
import { DEFAULT_TIMEZONE } from "@/lib/rules/config";
import { localDate } from "@/lib/rules/time";

export type CheckInState = { error?: string; saved?: boolean; round: number };

/** Save today's weight (CS-13). Only the weight is read; whose and which day come from the session and the user's zone. */
export async function saveCheckInAction(previous: CheckInState, form: FormData): Promise<CheckInState> {
  const user = await requireEditableUser();
  const zone = (await getProfile(user.id))?.timezone ?? DEFAULT_TIMEZONE;
  const decision = await recordCheckIn(weighIns, user.id, String(form.get("weightKg") ?? "").slice(0, 10), localDate(new Date(), zone));
  if (!decision.ok) return { round: previous.round, error: enCA.errors.OUT_OF_RANGE };
  // Burn, protein and the pace cap use the latest check-in (CS-02): every screen that shows them changes.
  for (const path of ["/progress", "/today", "/profile", "/scan"]) revalidatePath(path);
  return { round: previous.round + 1, saved: true };
}

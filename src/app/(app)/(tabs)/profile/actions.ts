"use server";

import { requireEditableUser } from "@/lib/auth/require-user";
import * as profiles from "@/lib/db/profiles";
import * as weighIns from "@/lib/db/weigh-ins";
import { saveProfile } from "@/lib/domain/profile";
import { enCA } from "@/lib/i18n/en-CA";
import { DEFAULT_TIMEZONE } from "@/lib/rules/config";
import { localDate } from "@/lib/rules/time";

export type SaveProfileResult = { ok: true } | { ok: false; errors: { field: string; message: string }[] };

const FIELDS = ["sex", "ageYears", "heightCm", "startWeightKg", "activity", "goalWeightKg", "pace", "eligible"] as const;

/** Profile's save on change. Only these fields are read; whose profile it is comes from the session. The rules run again here. */
export async function saveProfileAction(input: Record<string, string>): Promise<SaveProfileResult> {
  const user = await requireEditableUser();
  const form = Object.fromEntries(FIELDS.map((f) => [f, typeof input[f] === "string" ? input[f].slice(0, 20) : undefined]));
  const zone = (await profiles.getProfile(user.id))?.timezone ?? DEFAULT_TIMEZONE;
  const now = new Date();
  const { decision } = await saveProfile({ ...profiles, ...weighIns }, user.id, form, localDate(now, zone), now);
  if (decision.ok) return { ok: true };
  return { ok: false, errors: decision.errors.map((e) => ({ field: e.field ?? "", message: enCA.errors[e.code] })) };
}

// The profile at sign-in and the eligibility confirmation (CS-01). Calls the rules, then the repository passed in.
import { DEFAULT_TIMEZONE, PACE_OPTIONS, roundTo } from "@/lib/rules/config";
import { ageOn } from "@/lib/rules/numbers";
import { checkEligibility, validateProfile } from "@/lib/rules/profile";
import { isValidZone } from "@/lib/rules/time";
import { decide, type Activity, type Decision, type IsoDate, type Pace, type RuleError, type Sex } from "@/lib/rules/types";
import type { ProfileFields } from "./profile-view";

export type ProfileStore = {
  getProfile(userId: string): Promise<{ timezone: string } | null>;
  insertProfile(userId: string, timezone: string): Promise<boolean>;
  updateTimezone(userId: string, timezone: string): Promise<void>;
  setEligibleConfirmedAt(userId: string, at: Date): Promise<void>;
};

/**
 * After a sign-in: create the profile with the browser's time zone, or keep an existing one's zone up to date. `created` says
 * whether this was the first sign-in (→ Start, once) or a return (→ Today). A zone the browser did not send, or one that does not
 * exist, never replaces a stored one.
 */
export async function ensureProfile(store: ProfileStore, userId: string, browserZone: string): Promise<{ created: boolean }> {
  const zone = browserZone.length <= 64 && isValidZone(browserZone) ? browserZone : null;
  const existing = await store.getProfile(userId);
  if (!existing) return { created: await store.insertProfile(userId, zone ?? DEFAULT_TIMEZONE) };
  if (zone && zone !== existing.timezone) await store.updateTimezone(userId, zone);
  return { created: false };
}

/** Keep the saved zone in step with the browser's; a zone that doesn't exist (or is too long) never replaces the saved one. */
export async function syncTimezone(store: Pick<ProfileStore, "getProfile" | "updateTimezone">, userId: string, browserZone: string): Promise<{ changed: boolean }> {
  if (browserZone.length > 64 || !isValidZone(browserZone)) return { changed: false };
  const existing = await store.getProfile(userId);
  if (!existing || existing.timezone === browserZone) return { changed: false };
  await store.updateTimezone(userId, browserZone);
  return { changed: true };
}

/** CS-01: store the time of the confirmation; without the tick nothing is saved. */
export async function confirmEligibility(store: ProfileStore, userId: string, confirmed: boolean, now: Date): Promise<Decision> {
  const decision = checkEligibility(confirmed);
  if (decision.ok) await store.setEligibleConfirmedAt(userId, now);
  return decision;
}

// ---------------------------------------------------------------------------
// Saving Profile (T08)
// ---------------------------------------------------------------------------


export type FullProfile = {
  eligibleConfirmedAt: string | null;
  sex: Sex | null;
  ageYears: number | null;
  ageRecordedOn: IsoDate | null;
  heightCm: number | null;
  startWeightKg: number | null;
  startDate: IsoDate | null;
  activity: Activity;
  goalWeightKg: number | null;
  pace: Pace;
};

export type ProfilePatch = Omit<FullProfile, "eligibleConfirmedAt"> & { eligibleConfirmedAt?: string };

export type ProfileEditStore = {
  getFullProfile(userId: string): Promise<FullProfile | null>;
  latestCheckIn(userId: string): Promise<{ date: IsoDate; kg: number } | null>;
  updateProfile(userId: string, patch: ProfilePatch): Promise<void>;
};

const SEXES = ["female", "male"] as const;
const ACTIVITIES = ["light", "moderate", "active"] as const;

/** The form's text fields to values: empty is "not filled in yet"; something that isn't a number is OUT_OF_RANGE on that field. */
export function parseProfileForm(form: Record<string, string | undefined>): { fields: ProfileFields; errors: RuleError[] } {
  const errors: RuleError[] = [];
  const num = (field: string, step: number) => {
    const raw = (form[field] ?? "").trim().replace(",", ".");
    if (raw === "") return null;
    const value = Number(raw);
    if (!Number.isFinite(value)) {
      errors.push({ code: "OUT_OF_RANGE", field });
      return null;
    }
    return roundTo(value, step);
  };
  const pick = <T extends string>(options: readonly T[], value: string | undefined) => (options as readonly string[]).includes(value ?? "") ? (value as T) : null;
  const paceValue = Number(form.pace);
  return {
    fields: {
      sex: pick(SEXES, form.sex),
      ageYears: num("ageYears", 1),
      heightCm: num("heightCm", 0.1),
      startWeightKg: num("startWeightKg", 0.1),
      activity: pick(ACTIVITIES, form.activity) ?? "moderate",
      goalWeightKg: num("goalWeightKg", 0.1),
      pace: (PACE_OPTIONS as readonly number[]).includes(paceValue) ? (paceValue as Pace) : 0.5,
    },
    errors,
  };
}

/**
 * Save Profile (CS-01, CS-03). The rules decide on the whole form; nothing is saved when they refuse. A goal needs the
 * eligibility confirmation: someone who skipped Start can tick it here. The age's date moves to today only when the age itself
 * changed; the start date is the day the start weight was first saved.
 */
export async function saveProfile(
  store: ProfileEditStore,
  userId: string,
  form: Record<string, string | undefined>,
  today: IsoDate,
  now: Date,
): Promise<{ decision: Decision; saved?: ProfileFields }> {
  const stored = await store.getFullProfile(userId);
  if (!stored) return { decision: decide([{ code: "PROFILE_INCOMPLETE" }]) };
  const { fields, errors } = parseProfileForm(form);
  if (errors.length) return { decision: decide(errors) };

  const confirmsNow = !stored.eligibleConfirmedAt && form.eligible === "on";
  const latest = await store.latestCheckIn(userId);
  const decision = validateProfile(fields, { eligibleConfirmed: !!stored.eligibleConfirmedAt || confirmsNow, latestCheckInKg: latest?.kg });
  const extra: RuleError[] = [];
  // The database also keeps the goal 1 kg under the START weight (docs/schema.sql), which can be stricter after a weigh-in that went up.
  if (
    fields.goalWeightKg != null &&
    fields.startWeightKg != null &&
    roundTo(fields.startWeightKg - fields.goalWeightKg, 0.1) < 1 &&
    !decision.errors.some((e) => e.field === "goalWeightKg")
  ) {
    extra.push({ code: "GOAL_NOT_BELOW", field: "goalWeightKg" });
  }
  const all = decide([...decision.errors, ...extra]);
  if (!all.ok) return { decision: all };

  const storedAgeToday = stored.ageYears != null && stored.ageRecordedOn ? ageOn(stored.ageYears, stored.ageRecordedOn, today) : null;
  const age =
    fields.ageYears == null
      ? { ageYears: null, ageRecordedOn: null }
      : fields.ageYears === storedAgeToday
        ? { ageYears: stored.ageYears, ageRecordedOn: stored.ageRecordedOn }
        : { ageYears: fields.ageYears, ageRecordedOn: today };
  await store.updateProfile(userId, {
    sex: fields.sex,
    ...age,
    heightCm: fields.heightCm,
    startWeightKg: fields.startWeightKg,
    startDate: fields.startWeightKg == null ? null : (stored.startDate ?? today),
    activity: fields.activity,
    goalWeightKg: fields.goalWeightKg,
    pace: fields.pace,
    ...(confirmsNow ? { eligibleConfirmedAt: now.toISOString() } : {}),
  });
  return { decision: all, saved: fields };
}

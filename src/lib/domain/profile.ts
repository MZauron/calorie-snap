// The profile at sign-in and the eligibility confirmation (CS-01). Calls the rules, then the repository passed in.
import { DEFAULT_TIMEZONE } from "@/lib/rules/config";
import { checkEligibility } from "@/lib/rules/profile";
import { isValidZone } from "@/lib/rules/time";
import type { Decision } from "@/lib/rules/types";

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

/** CS-01: store the time of the confirmation; without the tick nothing is saved. */
export async function confirmEligibility(store: ProfileStore, userId: string, confirmed: boolean, now: Date): Promise<Decision> {
  const decision = checkEligibility(confirmed);
  if (decision.ok) await store.setEligibleConfirmedAt(userId, now);
  return decision;
}

// The profiles table. Server only. Every function takes the id of the signed-in user from `auth.getUser()`, never from a form:
// the service role bypasses RLS, so this scoping is what keeps one person out of another's row.
import "server-only";
import { adminClient } from "./admin";

export type StoredProfile = { id: string; timezone: string; eligibleConfirmedAt: string | null };

export async function getProfile(userId: string): Promise<StoredProfile | null> {
  const { data, error } = await adminClient().from("profiles").select("id, timezone, eligible_confirmed_at").eq("id", userId).maybeSingle();
  if (error) throw new Error(`profiles read failed: ${error.code}`);
  return data ? { id: data.id, timezone: data.timezone, eligibleConfirmedAt: data.eligible_confirmed_at } : null;
}

/** Creates the row; false when it was already there (two tabs signing in at once). */
export async function insertProfile(userId: string, timezone: string): Promise<boolean> {
  const { error } = await adminClient().from("profiles").insert({ id: userId, timezone });
  if (error?.code === "23505") return false;
  if (error) throw new Error(`profiles insert failed: ${error.code}`);
  return true;
}

export async function updateTimezone(userId: string, timezone: string): Promise<void> {
  const { error } = await adminClient().from("profiles").update({ timezone }).eq("id", userId);
  if (error) throw new Error(`profiles update failed: ${error.code}`);
}

/** Stores when eligibility was confirmed, once: a later confirmation keeps the first time. */
export async function setEligibleConfirmedAt(userId: string, at: Date): Promise<void> {
  const { error } = await adminClient()
    .from("profiles")
    .update({ eligible_confirmed_at: at.toISOString() })
    .eq("id", userId)
    .is("eligible_confirmed_at", null);
  if (error) throw new Error(`profiles update failed: ${error.code}`);
}

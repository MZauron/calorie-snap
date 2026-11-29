// The profiles table. Server only. Every function takes the id of the signed-in user from `auth.getUser()`, never from a form:
// the service role bypasses RLS, so this scoping is what keeps one person out of another's row.
import "server-only";
import type { FullProfile, ProfilePatch } from "@/lib/domain/profile";
import type { Pace } from "@/lib/rules/types";
import { adminClient } from "./admin";

export type StoredProfile = { id: string; timezone: string; eligibleConfirmedAt: string | null; /** CS-21: the simulated example is showing. */ demoMode: boolean };

export async function getProfile(userId: string): Promise<StoredProfile | null> {
  const { data, error } = await adminClient().from("profiles").select("id, timezone, eligible_confirmed_at, demo_mode").eq("id", userId).maybeSingle();
  if (error) throw new Error(`profiles read failed: ${error.code}`);
  return data ? { id: data.id, timezone: data.timezone, eligibleConfirmedAt: data.eligible_confirmed_at, demoMode: data.demo_mode } : null;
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


/** Everything Profile edits. */
export async function getFullProfile(userId: string): Promise<FullProfile | null> {
  const { data, error } = await adminClient()
    .from("profiles")
    .select("eligible_confirmed_at, sex, age_years, age_recorded_on, height_cm, start_weight_kg, start_date, activity, goal_weight_kg, pace_kg_week")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(`profiles read failed: ${error.code}`);
  if (!data) return null;
  return {
    eligibleConfirmedAt: data.eligible_confirmed_at,
    sex: data.sex,
    ageYears: data.age_years,
    ageRecordedOn: data.age_recorded_on,
    heightCm: data.height_cm,
    startWeightKg: data.start_weight_kg,
    startDate: data.start_date,
    activity: data.activity,
    goalWeightKg: data.goal_weight_kg,
    pace: Number(data.pace_kg_week) as Pace,
  };
}

export async function updateProfile(userId: string, patch: ProfilePatch): Promise<void> {
  const { error } = await adminClient()
    .from("profiles")
    .update({
      sex: patch.sex,
      age_years: patch.ageYears,
      age_recorded_on: patch.ageRecordedOn,
      height_cm: patch.heightCm,
      start_weight_kg: patch.startWeightKg,
      start_date: patch.startDate,
      activity: patch.activity,
      goal_weight_kg: patch.goalWeightKg,
      pace_kg_week: patch.pace,
      ...(patch.eligibleConfirmedAt ? { eligible_confirmed_at: patch.eligibleConfirmedAt } : {}),
    })
    .eq("id", userId);
  if (error) throw new Error(`profiles update failed: ${error.code}`);
}

// Profile's text boxes (shared by the server pages and the client form, so it can't live in the "use client" file).
import type { ProfileFields } from "@/lib/domain/profile-view";

export type ProfileFormValues = {
  sex: string;
  ageYears: string;
  heightCm: string;
  startWeightKg: string;
  activity: string;
  goalWeightKg: string;
  pace: string;
};

/** Profile's text boxes from its fields (the age is today's). */
export function profileFormValues(f: ProfileFields): ProfileFormValues {
  const text = (n: number | null) => (n == null ? "" : String(n));
  return {
    sex: f.sex ?? "",
    ageYears: text(f.ageYears),
    heightCm: text(f.heightCm),
    startWeightKg: text(f.startWeightKg),
    activity: f.activity,
    goalWeightKg: text(f.goalWeightKg),
    pace: String(f.pace),
  };
}

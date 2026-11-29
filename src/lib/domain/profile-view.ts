// What Profile shows from what the person entered (CS-02…07, CS-11): the daily numbers, the estimated weight, To lose and the
// timeline. Pure and safe in the browser: the page runs it as the person types, the server runs it again from the saved row.
import { ageOn, dailyNumbers, estimatedWeightKg, timeline, type DailyNumbers, type Timeline } from "@/lib/rules/numbers";
import { validateProfile } from "@/lib/rules/profile";
import type { Activity, IsoDate, Pace, Sex } from "@/lib/rules/types";

export type ProfileFields = {
  sex: Sex | null;
  /** The age today (the page turns the stored age and its date into this). */
  ageYears: number | null;
  heightCm: number | null;
  startWeightKg: number | null;
  activity: Activity;
  goalWeightKg: number | null;
  pace: Pace;
};

export type ProfileContext = {
  today: IsoDate;
  /** When the start weight was entered (null until it is saved: today, then). */
  startDate: IsoDate | null;
  latestCheckIn: { date: IsoDate; kg: number } | null;
  /** Days with at least one meal logged (Q13), not demo. */
  loggedDays: { date: IsoDate; eaten: number }[];
};

export type ProfileView = {
  /** null until About you is complete and in range. */
  numbers: DailyNumbers | null;
  /** CS-11 "Now (est.)": used for To lose and the timeline. */
  estimatedKg: number | null;
  /** null until the goal is there and allowed. */
  timeline: Timeline | null;
};

export function computeProfileView(f: ProfileFields, ctx: ProfileContext): ProfileView {
  const { sex, ageYears, heightCm, startWeightKg } = f;
  if (sex == null || ageYears == null || heightCm == null || startWeightKg == null) return { numbers: null, estimatedKg: null, timeline: null };
  const body = validateProfile({ sex, ageYears, heightCm, startWeightKg }, { eligibleConfirmed: true });
  if (!body.ok) return { numbers: null, estimatedKg: null, timeline: null };

  const currentKg = ctx.latestCheckIn?.kg ?? startWeightKg;
  const numbers = dailyNumbers({ sex, age: ageYears, heightCm, currentKg, activity: f.activity, pace: f.pace });
  const anchor = ctx.latestCheckIn ?? { date: ctx.startDate ?? ctx.today, kg: startWeightKg };
  const estimatedKg = estimatedWeightKg(
    anchor,
    ctx.loggedDays.map((d) => ({ date: d.date, deficit: numbers.burn - d.eaten })),
    ctx.today,
  );

  // The goal only counts once the rules accept it (eligibility is checked on save, not here).
  const goal = f.goalWeightKg;
  const goalOk = goal != null && validateProfile({ ...f, goalWeightKg: goal }, { eligibleConfirmed: true, latestCheckInKg: ctx.latestCheckIn?.kg }).ok;
  return {
    numbers,
    estimatedKg,
    timeline: goalOk ? timeline({ estimatedKg, goalKg: goal, deficitKcal: numbers.deficit, today: ctx.today }) : null,
  };
}

/** The stored profile as Profile's fields (the age is today's: the age entered plus the years since). */
export function profileFieldsFrom(
  stored: { sex: Sex | null; ageYears: number | null; ageRecordedOn: IsoDate | null; heightCm: number | null; startWeightKg: number | null; activity: Activity; goalWeightKg: number | null; pace: Pace } | null,
  today: IsoDate,
): ProfileFields {
  return {
    sex: stored?.sex ?? null,
    ageYears: stored?.ageYears != null && stored.ageRecordedOn ? ageOn(stored.ageYears, stored.ageRecordedOn, today) : null,
    heightCm: stored?.heightCm ?? null,
    startWeightKg: stored?.startWeightKg ?? null,
    activity: stored?.activity ?? "moderate",
    goalWeightKg: stored?.goalWeightKg ?? null,
    pace: stored?.pace ?? 0.5,
  };
}

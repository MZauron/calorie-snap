// What Progress shows (T14; CS-11): the weight tiles, the chart's lines, Projected today / You today / Difference, % of the way and
// the Projection card. Pure: the page passes the profile, the check-ins and the logged days.
import {
  averageDeficit,
  planDifference,
  planEndDate,
  planWeightKg,
  progressToGoal,
  timeline,
  weightSeries,
  type Anchor,
  type DailyNumbers,
  type PlanStatus,
  type Timeline,
} from "@/lib/rules/numbers";
import { roundKg } from "@/lib/rules/config";
import type { IsoDate } from "@/lib/rules/types";
import { computeProfileView, type ProfileFields } from "./profile-view";

/** Below this many logged days the chart would mostly be guesswork, so Progress asks for more (T14). */
export const MIN_LOGGED_DAYS = 3;

export type ProgressContext = { today: IsoDate; startDate: IsoDate | null; checkIns: Anchor[]; days: { date: IsoDate; eaten: number }[] };

export type ProgressView =
  | { state: "incomplete" }
  | {
      state: "ready";
      numbers: DailyNumbers;
      start: Anchor;
      goalKg: number;
      estimatedKg: number;
      /** start − estimated, to 0.1 kg (negative if the estimate went up). */
      lostKg: number;
      /** Completed days with a meal logged since the start (Q13). */
      loggedDays: number;
      enoughData: boolean;
      series: Anchor[];
      checkIns: Anchor[];
      planToday: number;
      planEnd: IsoDate;
      difference: { differenceKg: number; status: PlanStatus };
      progress: { percent: number; toGoKg: number };
      projection: Timeline;
      averageDeficit: number | null;
    };

export function computeProgress(fields: ProfileFields, ctx: ProgressContext): ProgressView {
  if (fields.startWeightKg == null || fields.goalWeightKg == null || !ctx.startDate) return { state: "incomplete" };
  const latest = [...ctx.checkIns].sort((a, b) => a.date.localeCompare(b.date)).at(-1) ?? null;
  const view = computeProfileView(fields, { today: ctx.today, startDate: ctx.startDate, latestCheckIn: latest, loggedDays: ctx.days });
  if (!view.numbers || !view.timeline) return { state: "incomplete" };
  const numbers = view.numbers;

  const start = { date: ctx.startDate, kg: fields.startWeightKg };
  const goalKg = fields.goalWeightKg;
  const completed = ctx.days.filter((d) => d.date >= start.date && d.date < ctx.today).map((d) => ({ date: d.date, deficit: numbers.burn - d.eaten }));
  const checkIns = ctx.checkIns.filter((c) => c.date >= start.date && c.date <= ctx.today);
  const series = weightSeries({ start, checkIns, days: completed, today: ctx.today });
  const estimatedKg = series.at(-1)!.kg;
  const pace = numbers.effectivePace;
  const planToday = planWeightKg({ startKg: start.kg, startDate: start.date, paceKgWeek: pace, goalKg, on: ctx.today });
  return {
    state: "ready",
    numbers,
    start,
    goalKg,
    estimatedKg,
    lostKg: roundKg(start.kg - estimatedKg),
    loggedDays: completed.length,
    enoughData: completed.length >= MIN_LOGGED_DAYS,
    series,
    checkIns,
    planToday,
    planEnd: planEndDate({ startKg: start.kg, startDate: start.date, paceKgWeek: pace, goalKg }),
    difference: planDifference(estimatedKg, planToday),
    progress: progressToGoal({ startKg: start.kg, estimatedKg, goalKg }),
    projection: timeline({ estimatedKg, goalKg, deficitKcal: numbers.deficit, today: ctx.today }),
    averageDeficit: averageDeficit(completed),
  };
}

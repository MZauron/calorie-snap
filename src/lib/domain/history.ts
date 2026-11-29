// Daily history and the day detail (T17; CS-10, CS-12, CS-20; Q13, Q18). Pure.
import { roundTo } from "@/lib/rules/config";
import { dayDeficit, dayStatus, fatBurnedGrams, streak, type DayStatus } from "@/lib/rules/days";
import { canEditMeal } from "@/lib/rules/meals";
import type { DailyNumbers } from "@/lib/rules/numbers";
import { addDays, isIsoDate } from "@/lib/rules/time";
import { macroProgress } from "@/lib/rules/today";
import type { IsoDate } from "@/lib/rules/types";
import type { MealRow } from "./meals";

/** Daily history shows the last two weeks (build decision: the prototype shows a list without saying how long). */
export const HISTORY_DAYS = 14;

export type HistoryRow = { date: IsoDate; eaten: number | null; status: DayStatus; deficit: number | null };

export function historyRows(input: {
  numbers: Pick<DailyNumbers, "burn" | "limit" | "minimum">;
  days: { date: IsoDate; eaten: number }[];
  startDate: IsoDate;
  today: IsoDate;
}): { rows: HistoryRow[]; streak: number } {
  const byDate = new Map(input.days.map((d) => [d.date, d.eaten]));
  const statusOn = (date: IsoDate): DayStatus => {
    const eaten = byDate.get(date);
    return dayStatus({ date, eaten: eaten ?? 0, meals: eaten === undefined ? 0 : 1 }, { limit: input.numbers.limit, minimum: input.numbers.minimum, today: input.today });
  };
  const rows: HistoryRow[] = [];
  for (let i = 0; i < HISTORY_DAYS; i += 1) {
    const date = addDays(input.today, -i);
    if (date < input.startDate) break;
    const eaten = byDate.get(date) ?? null;
    rows.push({ date, eaten, status: statusOn(date), deficit: eaten === null ? null : dayDeficit(input.numbers.burn, eaten) });
  }
  return { rows, streak: streak(statusOn, input.today, 3660) };
}

/** A day the detail page may show: a real date from the start to today. Anything else is a 404. */
export const dayInRange = (date: string, startDate: IsoDate | null, today: IsoDate) => isIsoDate(date) && date <= today && (!startDate || date >= startDate);

export type DayView = {
  eaten: number;
  limit: number;
  minimum: number;
  status: DayStatus;
  deficit: number;
  fatGrams: number;
  macros: ReturnType<typeof macroProgress>;
  /** Q18: meals of today and the past 7 days can be changed. */
  editable: boolean;
};

export function computeDay(input: { numbers: DailyNumbers; meals: MealRow[]; date: IsoDate; today: IsoDate }): DayView {
  const eaten = input.meals.reduce((s, m) => s + m.kcal, 0);
  const sum = (k: "protein" | "carbs" | "fat") => roundTo(input.meals.reduce((s, m) => s + m[k], 0), 0.1);
  const n = input.numbers;
  const deficit = dayDeficit(n.burn, eaten);
  return {
    eaten,
    limit: n.limit,
    minimum: n.minimum,
    status: dayStatus({ date: input.date, eaten, meals: input.meals.length }, { limit: n.limit, minimum: n.minimum, today: input.today }),
    deficit,
    fatGrams: Math.max(0, fatBurnedGrams(deficit)),
    macros: macroProgress({ protein: n.protein, carbs: n.carbs, fat: n.fat }, { protein: sum("protein"), carbs: sum("carbs"), fat: sum("fat") }),
    editable: canEditMeal(input.date, input.today),
  };
}


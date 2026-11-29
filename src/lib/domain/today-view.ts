// What Today shows (CS-06, 08, 09; Q10): the ring card, the macros and the protein tip, from the profile and the day's meals.
// Pure and safe in the browser: removing a meal re-runs it at once, and the server runs it again on the next load.
import { macroProgress, proteinTip, todaySummary, type ProteinProgress, type TargetProgress, type TodaySummary } from "@/lib/rules/today";
import type { DailyNumbers } from "@/lib/rules/numbers";
import type { Macros } from "@/lib/rules/types";
import type { MealRow } from "./meals";
import { computeProfileView, type ProfileContext, type ProfileFields } from "./profile-view";

export type TodayView = {
  /** null until the profile has what the daily numbers need. */
  numbers: DailyNumbers | null;
  eaten: Macros & { kcal: number };
  summary: TodaySummary | null;
  macros: { protein: ProteinProgress; carbs: TargetProgress; fat: TargetProgress } | null;
  tip: { grams: number; kcal: number } | null;
};

export function computeToday(fields: ProfileFields, ctx: ProfileContext, meals: Pick<MealRow, "kcal" | "protein" | "carbs" | "fat">[]): TodayView {
  const eaten = meals.reduce((sum, m) => ({ kcal: sum.kcal + m.kcal, protein: sum.protein + m.protein, carbs: sum.carbs + m.carbs, fat: sum.fat + m.fat }), {
    kcal: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  });
  const numbers = computeProfileView(fields, ctx).numbers;
  if (!numbers) return { numbers: null, eaten, summary: null, macros: null, tip: null };
  const summary = todaySummary({ limit: numbers.limit, burn: numbers.burn, eaten: eaten.kcal });
  const macros = macroProgress({ protein: numbers.protein, carbs: numbers.carbs, fat: numbers.fat }, eaten);
  return { numbers, eaten, summary, macros, tip: proteinTip({ proteinLeft: macros.protein.toGo, kcalLeft: summary.left }) };
}

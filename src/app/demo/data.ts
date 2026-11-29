// The simulated example for /demo (CS-21): generated for today, no account, nothing read from or written to the database.
import { demoDays, demoExample, type DemoData } from "@/lib/demo/example";
import { DEFAULT_TIMEZONE } from "@/lib/rules/config";
import { localDate, startOfDay } from "@/lib/rules/time";
import type { IsoDate } from "@/lib/rules/types";
import type { MealRow } from "@/lib/domain/meals";

/** /demo has no profile to read a zone from: the default zone's today. */
export const DEMO_ZONE = DEFAULT_TIMEZONE;

export function demoToday(): { today: IsoDate; data: DemoData; days: { date: IsoDate; eaten: number }[] } {
  const today = localDate(new Date(), DEMO_ZONE);
  const data = demoExample(today);
  return { today, data, days: demoDays(data) };
}

/** The example's meals of a day, as the screens list them. */
export function demoMealsOn(data: DemoData, date: IsoDate): MealRow[] {
  return data.meals
    .filter((m) => m.date === date)
    .map((m, i) => ({
      id: `demo-${date}-${i}`,
      eatenAt: new Date(startOfDay(date, DEMO_ZONE).getTime() + m.minutes * 60_000).toISOString(),
      mealType: m.mealType,
      name: m.name,
      kcal: m.kcal,
      protein: m.protein,
      carbs: m.carbs,
      fat: m.fat,
      portion: 1,
    }));
}

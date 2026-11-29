// The Calorie deficit card and Calories this week (T16; CS-10, CS-12; Q13). Pure.
import { addDays, weekday } from "@/lib/rules/time";
import { dayDeficit, lastFullDays, weekBars, type Day, type WeekBar } from "@/lib/rules/days";
import type { IsoDate } from "@/lib/rules/types";

export type DeficitChip =
  | { date: IsoDate; weekday: number; kind: "day"; deficit: number }
  | { date: IsoDate; weekday: number; kind: "not_logged" }
  /** Today is still going: its chip shows where the day ends if the person eats to their limit (burn − limit). */
  | { date: IsoDate; weekday: number; kind: "today"; endsNear: number };

export type WeekView = {
  full: { count: number; totalDeficit: number; kg: number };
  chips: DeficitChip[];
  bars: WeekBar[];
  average: number | null;
  limit: number;
};

export function computeWeek(input: { burn: number; limit: number; days: { date: IsoDate; eaten: number }[]; today: IsoDate }): WeekView {
  const days: Day[] = input.days.map((d) => ({ date: d.date, eaten: d.eaten, meals: 1 }));
  const full = lastFullDays(days, { burn: input.burn, today: input.today });
  const byDate = new Map(days.map((d) => [d.date, d]));
  const chips: DeficitChip[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = addDays(input.today, -i);
    const day = byDate.get(date);
    if (i === 0) chips.push({ date, weekday: weekday(date), kind: "today", endsNear: input.burn - input.limit });
    else if (!day) chips.push({ date, weekday: weekday(date), kind: "not_logged" });
    else chips.push({ date, weekday: weekday(date), kind: "day", deficit: dayDeficit(input.burn, day.eaten) });
  }
  const { bars, average } = weekBars(days, { limit: input.limit, today: input.today });
  return { full: { count: full.days.length, totalDeficit: full.totalDeficit, kg: full.kg }, chips, bars, average, limit: input.limit };
}

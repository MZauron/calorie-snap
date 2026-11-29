// The simulated example (T20; CS-21): eight weeks of the prototype's example person, generated from a fixed seed relative to
// today, so /demo and "Load simulated example" always show the same kind of numbers as the prototype:
// male, 32, 178 cm, 86.0 → 75 kg, Moderate, 0.5 kg a week; check-ins at the start (86.0), three weeks in (84.9) and six weeks
// in (83.1); today 1190 kcal eaten of a 2220 limit (1030 left); Now (est.) 81.8; the last week the prototype's chips.
// Pure: no clock (today is passed in), no I/O.
import { addDays } from "@/lib/rules/time";
import type { IsoDate, MealType } from "@/lib/rules/types";
import type { ProfileFields } from "@/lib/domain/profile-view";

export const DEMO_DAYS = 56;
export const DEMO_BURN = 2770; // at the 83.1 check-in (CS-02b): the deficits below are worked out against it

export type DemoMeal = { date: IsoDate; minutes: number; mealType: MealType; name: string; kcal: number; protein: number; carbs: number; fat: number };
export type DemoData = {
  fields: ProfileFields;
  startDate: IsoDate;
  checkIns: { date: IsoDate; kg: number }[];
  meals: DemoMeal[];
  foods: string[];
};

/** Mulberry32: a tiny seeded random number generator, the same numbers every time. */
function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Meals a day is made of: [name, type, minutes after midnight, share of the day, protein, carbs, fat per 100 kcal]. */
const DAY_SHAPES: [string, MealType, number, number, number, number, number][][] = [
  [
    ["Greek yogurt & berries", "breakfast", 8 * 60 + 10, 0.22, 7.9, 12.1, 2.1],
    ["Chicken burrito bowl", "lunch", 12 * 60 + 45, 0.4, 6.8, 11, 2.9],
    ["Salmon, rice & broccoli", "dinner", 18 * 60 + 30, 0.38, 6.8, 8.9, 3.8],
  ],
  [
    ["Oatmeal with banana & peanut butter", "breakfast", 7 * 60 + 40, 0.24, 3.3, 14.5, 3.3],
    ["Turkey sandwich", "lunch", 12 * 60 + 15, 0.3, 6.8, 11.4, 2.7],
    ["Apple & peanut butter", "snack", 15 * 60 + 30, 0.1, 2.5, 11.4, 5.7],
    ["Spaghetti with meat sauce", "dinner", 19 * 60, 0.36, 5.4, 13.1, 2.9],
  ],
  [
    ["Scrambled eggs on toast", "breakfast", 8 * 60 + 30, 0.2, 5.7, 8, 4.9],
    ["Chicken Caesar salad", "lunch", 12 * 60 + 30, 0.32, 7.3, 3.1, 6.4],
    ["Beef stir-fry with rice", "dinner", 18 * 60 + 45, 0.48, 5.3, 11.7, 3.3],
  ],
];

/** The last week as in the prototype (6 days ago … yesterday): deficits 1050, 930, 1060, 490, 1345, 1120 against 2770. */
const LAST_WEEK = [1720, 1840, 1710, 2280, 1425, 1650];
/** The week before: chosen so the deficits since the 83.1 check-in add up to 10010 kcal → Now (est.) 81.8 (CS-11b). */
const WEEK_BEFORE = [2290, 2250, 2160, 2380, 2210, 2265, 2340, 2250];

function mealsFor(date: IsoDate, eaten: number, shape: (typeof DAY_SHAPES)[number]): DemoMeal[] {
  let left = eaten;
  return shape.map(([name, mealType, minutes, share, p, c, f], i) => {
    const kcal = i === shape.length - 1 ? left : Math.round((eaten * share) / 10) * 10;
    left -= kcal;
    const per = kcal / 100;
    return { date, minutes, mealType, name, kcal, protein: Math.round(p * per), carbs: Math.round(c * per), fat: Math.round(f * per) };
  });
}

/** The example person (the same whatever the day). */
export const DEMO_FIELDS: ProfileFields = { sex: "male", ageYears: 32, heightCm: 178, startWeightKg: 86, activity: "moderate", goalWeightKg: 75, pace: 0.5 };
export const DEMO_FOODS = ["Chicken", "Rice", "Eggs", "Greek yogurt", "Berries", "Salmon"];

export function demoExample(today: IsoDate): DemoData {
  const rand = random(20261124);
  const startDate = addDays(today, -DEMO_DAYS);
  const meals: DemoMeal[] = [];
  for (let back = DEMO_DAYS; back >= 1; back -= 1) {
    const date = addDays(today, -back);
    const eaten =
      back <= 6 ? LAST_WEEK[6 - back]! : back <= 14 ? WEEK_BEFORE[14 - back]! : Math.round((1980 + rand() * 360) / 10) * 10; // 1980–2340
    meals.push(...mealsFor(date, eaten, DAY_SHAPES[back % DAY_SHAPES.length]!));
  }
  // Today so far, as in the prototype: 1190 kcal and 71 g protein.
  meals.push(
    { date: today, minutes: 8 * 60 + 10, mealType: "breakfast", name: "Greek yogurt & berries", kcal: 280, protein: 22, carbs: 34, fat: 6 },
    { date: today, minutes: 12 * 60 + 45, mealType: "lunch", name: "Chicken burrito bowl", kcal: 620, protein: 42, carbs: 68, fat: 18 },
    { date: today, minutes: 15 * 60 + 30, mealType: "snack", name: "Apple & peanut butter", kcal: 290, protein: 7, carbs: 30, fat: 16 },
  );
  return {
    fields: DEMO_FIELDS,
    startDate,
    checkIns: [
      { date: startDate, kg: 86 },
      { date: addDays(startDate, 21), kg: 84.9 },
      { date: addDays(startDate, 42), kg: 83.1 },
    ],
    meals,
    foods: DEMO_FOODS,
  };
}

/** Logged days (date and kcal) from the example's meals, oldest first. */
export function demoDays(data: DemoData): { date: IsoDate; eaten: number }[] {
  const byDate = new Map<IsoDate, number>();
  for (const m of data.meals) byDate.set(m.date, (byDate.get(m.date) ?? 0) + m.kcal);
  return [...byDate.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, eaten]) => ({ date, eaten }));
}

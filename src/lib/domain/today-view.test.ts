import { describe, expect, it } from "vitest";
import { computeToday } from "./today-view";

/** The prototype's example person on Nov 24 (CS-02b): burn 2770, limit 2220, protein 135 g. */
const fields = { sex: "male", ageYears: 32, heightCm: 178, startWeightKg: 86, activity: "moderate", goalWeightKg: 75, pace: 0.5 } as const;
const ctx = { today: "2026-11-24", startDate: "2026-09-29", latestCheckIn: { date: "2026-11-10", kg: 83.1 }, loggedDays: [] };
const meals = [
  { kcal: 280, protein: 22, carbs: 34, fat: 6 },
  { kcal: 620, protein: 42, carbs: 68, fat: 18 },
  { kcal: 290, protein: 7, carbs: 30, fat: 16 },
];

describe("computeToday", () => {
  it("CS-08a eaten 1190 of 2220: 1030 left, deficit so far 1580, ends near 550", () => {
    const v = computeToday(fields, ctx, meals);
    expect(v.numbers).toMatchObject({ burn: 2770, limit: 2220, protein: 135 });
    expect(v.summary).toEqual({ eaten: 1190, left: 1030, over: 0, deficitSoFar: 1580, endsNear: 550 });
    expect(v.macros?.protein).toEqual({ target: 135, eaten: 71, toGo: 64, met: false });
    expect(v.tip).toEqual({ grams: 64, kcal: 1030 });
  });
  it("removing a meal changes every number", () => {
    const v = computeToday(fields, ctx, meals.slice(0, 2));
    expect(v.summary).toEqual({ eaten: 900, left: 1320, over: 0, deficitSoFar: 1870, endsNear: 550 });
    expect(v.macros?.protein.toGo).toBe(71);
    expect(v.tip).toEqual({ grams: 71, kcal: 1320 });
  });
  it("over the limit: N kcal over, no tip", () => {
    const v = computeToday(fields, ctx, [...meals, { kcal: 1500, protein: 30, carbs: 150, fat: 60 }]);
    expect(v.summary).toMatchObject({ left: -470, over: 470 });
    expect(v.tip).toBeNull();
  });
  it("nothing eaten, and a profile not filled in", () => {
    expect(computeToday(fields, ctx, []).summary).toMatchObject({ eaten: 0, left: 2220, deficitSoFar: 2770 });
    const blank = computeToday({ ...fields, heightCm: null }, ctx, meals);
    expect(blank).toMatchObject({ numbers: null, summary: null, macros: null, tip: null });
    expect(blank.eaten.kcal).toBe(1190);
  });
});

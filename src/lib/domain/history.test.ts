import { describe, expect, it, vi } from "vitest";
import { dailyNumbers } from "@/lib/rules/numbers";
import { editMeal, type EditMealStore } from "./edit-meal";
import { computeDay, dayInRange, historyRows } from "./history";
import type { MealSnapshot } from "./meals";

const today = "2026-11-24"; // Tuesday
const numbers = dailyNumbers({ sex: "male", age: 32, heightCm: 178, currentKg: 83.1, activity: "moderate", pace: 0.5 }); // burn 2770, limit 2220, min 1500

describe("Daily history (CS-12)", () => {
  const days = [
    { date: "2026-11-24", eaten: 1190 },
    { date: "2026-11-23", eaten: 2000 },
    { date: "2026-11-22", eaten: 1425 },
    { date: "2026-11-21", eaten: 2300 },
  ];
  it("CS-12a Sunday at 1425 is Too low; Over, Under and Not logged; newest first, from the start date", () => {
    const { rows } = historyRows({ numbers, days, startDate: "2026-11-20", today });
    expect(rows.map((r) => [r.date, r.status, r.deficit])).toEqual([
      ["2026-11-24", "under", 1580],
      ["2026-11-23", "under", 770],
      ["2026-11-22", "too_low", 1345],
      ["2026-11-21", "over", 470],
      ["2026-11-20", "not_logged", null],
    ]);
  });
  it("CS-12b today Under, Monday Under, Sunday Too low: a 2-day streak", () => {
    expect(historyRows({ numbers, days, startDate: "2026-11-01", today }).streak).toBe(2);
  });
  it("shows at most two weeks", () => {
    expect(historyRows({ numbers, days, startDate: "2026-01-01", today }).rows).toHaveLength(14);
  });
});

describe("the day detail", () => {
  const meal = (kcal: number, protein: number) => ({ id: `id-${kcal}`, eatenAt: "2026-11-22T17:00:00Z", mealType: "lunch" as const, name: "Meal", kcal, protein, carbs: 30, fat: 10 });
  it("CS-10b a 1345 kcal deficit is about 175 g of fat; Too low with the minimum; protein 30 g short; editable within 7 days", () => {
    const day = computeDay({ numbers, meals: [meal(1000, 70), meal(425, 35)], date: "2026-11-22", today });
    expect(day).toMatchObject({ eaten: 1425, limit: 2220, minimum: 1500, status: "too_low", deficit: 1345, fatGrams: 175, editable: true });
    expect(day.macros.protein).toEqual({ target: 135, eaten: 105, toGo: 30, met: false });
    expect(computeDay({ numbers, meals: [], date: "2026-11-10", today }).editable).toBe(false);
  });
  it("no negative fat for a day over the burn", () => {
    expect(computeDay({ numbers, meals: [meal(3000, 100)], date: "2026-11-22", today }).fatGrams).toBe(0);
  });
  it("only real dates from the start to today are pages (anything else is a 404)", () => {
    expect(dayInRange("2026-11-22", "2026-11-01", today)).toBe(true);
    expect(["2026-11-25", "2026-10-31", "2026-02-30", "yesterday", "../today"].map((d) => dayInRange(d, "2026-11-01", today))).toEqual([false, false, false, false, false]);
  });
});

describe("editMeal (Q18)", () => {
  const snapshot: MealSnapshot = {
    id: "11111111-0000-4000-8000-000000000001",
    eatenAt: "2026-11-22T17:00:00Z",
    localDate: "2026-11-22",
    mealType: "lunch",
    name: "Pizza",
    kcal: 480,
    protein: 20,
    carbs: 56,
    fat: 17,
    portion: 1,
    source: "photo",
    confidence: 0.87,
    note: null,
    items: [],
  };
  const store = (meal: MealSnapshot | null) => ({ getMeal: vi.fn<EditMealStore["getMeal"]>(async () => meal), updateMeal: vi.fn<EditMealStore["updateMeal"]>(async () => {}) });
  it("scales the totals with the portion and changes the meal type", async () => {
    const s = store(snapshot);
    expect((await editMeal(s, "u1", { mealId: snapshot.id, portion: 1.5, mealType: "dinner" }, today)).ok).toBe(true);
    expect(s.updateMeal).toHaveBeenCalledExactlyOnceWith("u1", snapshot.id, { portion: 1.5, mealType: "dinner", kcal: 720, protein: 30, carbs: 84, fat: 25.5 });
  });
  it("from a portion of 1.5 back to 1", async () => {
    const s = store({ ...snapshot, portion: 1.5, kcal: 720 });
    await editMeal(s, "u1", { mealId: snapshot.id, portion: 1, mealType: "lunch" }, today);
    expect(s.updateMeal.mock.calls[0]![2]).toMatchObject({ kcal: 480 });
  });
  it("refuses another user's meal, a meal older than 7 days, a portion off the steps or over the limit", async () => {
    const none = store(null);
    expect((await editMeal(none, "u1", { mealId: snapshot.id, portion: 1, mealType: "lunch" }, today)).ok).toBe(false);
    const old = store({ ...snapshot, localDate: "2026-11-16" });
    expect((await editMeal(old, "u1", { mealId: snapshot.id, portion: 1, mealType: "lunch" }, today)).errors).toEqual([{ code: "MEAL_INVALID", field: "mealId" }]);
    const s = store({ ...snapshot, kcal: 2000 });
    expect((await editMeal(s, "u1", { mealId: snapshot.id, portion: 1.1, mealType: "lunch" }, today)).errors).toEqual([{ code: "MEAL_INVALID", field: "portion" }]);
    expect((await editMeal(s, "u1", { mealId: snapshot.id, portion: 3, mealType: "lunch" }, today)).errors).toEqual([{ code: "MEAL_INVALID", field: "kcal" }]);
    expect(s.updateMeal).not.toHaveBeenCalled();
  });
});

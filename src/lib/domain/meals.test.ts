import { describe, expect, it } from "vitest";
import { removeMeal, restoreMeal, type MealSnapshot, type MealStore } from "./meals";

const ALEX = "aaaaaaaa-0000-4000-8000-000000000001";
const BEA = "bbbbbbbb-0000-4000-8000-000000000002";
const pizza: MealSnapshot = {
  id: "11111111-0000-4000-8000-000000000001",
  eatenAt: "2026-11-24T17:45:00.000Z",
  localDate: "2026-11-24",
  mealType: "lunch",
  name: "Margherita pizza, 2 slices",
  kcal: 640,
  protein: 20,
  carbs: 56,
  fat: 35,
  portion: 1,
  source: "photo",
  confidence: 0.87,
  note: "Cooked in oil",
  items: [
    { position: 0, name: "Thin-crust pizza", amount: "2 slices", kcal: 480, protein: 20, carbs: 56, fat: 17, origin: "model" },
    { position: 1, name: "Cooking oil", amount: "1 tbsp", kcal: 120, protein: 0, carbs: 0, fat: 14, origin: "adjustment" },
  ],
};

function fakeStore(rows: { userId: string; meal: MealSnapshot }[] = []): MealStore & { rows: typeof rows } {
  return {
    rows,
    async deleteMeal(userId, id) {
      const i = rows.findIndex((r) => r.userId === userId && r.meal.id === id);
      return i < 0 ? null : rows.splice(i, 1)[0]!.meal;
    },
    async insertMeal(userId, meal) {
      if (rows.some((r) => r.meal.id === meal.id)) return "exists";
      rows.push({ userId, meal });
      return "inserted";
    },
  };
}

describe("removeMeal and restoreMeal", () => {
  it("× removes the user's meal and hands back everything needed to undo; Undo puts it back as it was", async () => {
    const store = fakeStore([{ userId: ALEX, meal: pizza }]);
    const removed = await removeMeal(store, ALEX, pizza.id);
    expect(removed).toEqual(pizza);
    expect(store.rows).toEqual([]);
    expect(await restoreMeal(store, ALEX, JSON.parse(JSON.stringify(removed)), "2026-11-24")).toEqual({ ok: true, errors: [] });
    expect(store.rows).toEqual([{ userId: ALEX, meal: pizza }]);
  });
  it("another user's meal id removes nothing", async () => {
    const store = fakeStore([{ userId: BEA, meal: pizza }]);
    expect(await removeMeal(store, ALEX, pizza.id)).toBeNull();
    expect(store.rows).toHaveLength(1);
    expect(await removeMeal(store, ALEX, "not-an-id")).toBeNull();
  });
  it("Undo saves for the signed-in user, and twice is still one meal", async () => {
    const store = fakeStore();
    await restoreMeal(store, ALEX, { ...pizza, userId: BEA, user_id: BEA }, "2026-11-24");
    await restoreMeal(store, ALEX, pizza, "2026-11-24");
    expect(store.rows).toEqual([{ userId: ALEX, meal: pizza }]);
  });
  it("Undo checks the snapshot again (CS-19, Q18): limits, shape, confidence only on a photo, the day within the edit window", async () => {
    const store = fakeStore();
    const today = "2026-11-24";
    expect((await restoreMeal(store, ALEX, { ...pizza, kcal: 6000 }, today)).errors).toEqual([{ code: "MEAL_INVALID", field: "kcal" }]);
    expect((await restoreMeal(store, ALEX, { ...pizza, portion: 1.1 }, today)).errors).toEqual([{ code: "MEAL_INVALID", field: "portion" }]);
    expect((await restoreMeal(store, ALEX, { ...pizza, source: "search" }, today)).errors).toEqual([{ code: "MEAL_INVALID", field: "confidence" }]);
    expect((await restoreMeal(store, ALEX, { ...pizza, localDate: "2026-11-01" }, today)).errors).toEqual([{ code: "MEAL_INVALID", field: "localDate" }]);
    expect((await restoreMeal(store, ALEX, { ...pizza, items: [{ ...pizza.items[0], kcal: 4000 }] }, today)).ok).toBe(false);
    expect((await restoreMeal(store, ALEX, "pizza", today)).ok).toBe(false);
    expect(store.rows).toEqual([]);
  });
});

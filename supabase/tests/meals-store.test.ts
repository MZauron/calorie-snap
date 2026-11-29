// src/lib/db/meals.ts against the local Supabase API with the service role: scoped to the user, items kept through Undo.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { deleteMeal, getMeal, insertMeal, listMealsForDay, recentMeals } from "@/lib/db/meals";
import type { MealSnapshot } from "@/lib/domain/meals";
import { apiEnabled, closeDb, q } from "./helpers";

describe.skipIf(!apiEnabled)("meals repository", () => {
  const alex = randomUUID();
  const bea = randomUUID();
  const meal = (id: string, over: Partial<MealSnapshot> = {}): MealSnapshot => ({
    id,
    eatenAt: "2026-11-24T17:45:00.000Z",
    localDate: "2026-11-24",
    mealType: "lunch",
    name: "Chicken burrito bowl",
    kcal: 620,
    protein: 42,
    carbs: 68,
    fat: 18,
    portion: 1,
    source: "photo",
    confidence: 0.87,
    note: "Cooked in oil",
    items: [
      { position: 0, name: "Burrito bowl", amount: "1 bowl", kcal: 500, protein: 42, carbs: 68, fat: 4, origin: "model" },
      { position: 1, name: "Cooking oil", amount: "1 tbsp", kcal: 120, protein: 0, carbs: 0, fat: 14, origin: "adjustment" },
    ],
    ...over,
  });
  const lunch = randomUUID();
  const breakfast = randomUUID();
  const beas = randomUUID();

  beforeAll(async () => {
    for (const id of [alex, bea]) {
      await q("insert into auth.users (id, email) values ($1, $2)", [id, `${id}@example.test`]);
      await q("insert into profiles (id) values ($1)", [id]);
    }
    await insertMeal(alex, meal(lunch));
    await insertMeal(alex, meal(breakfast, { eatenAt: "2026-11-24T13:10:00.000Z", mealType: "breakfast", name: "Greek yogurt & berries", kcal: 280, source: "search", confidence: null, note: null, items: [] }));
    await insertMeal(bea, meal(beas));
  });
  afterAll(async () => {
    await q("delete from auth.users where id = any($1)", [[alex, bea]]);
    await closeDb();
  });

  it("lists one day's meals for the user, in the order eaten", async () => {
    expect((await listMealsForDay(alex, "2026-11-24")).map((m) => [m.name, m.kcal, m.portion])).toEqual([
      ["Greek yogurt & berries", 280, 1],
      ["Chicken burrito bowl", 620, 1],
    ]);
    expect(await listMealsForDay(alex, "2026-11-25")).toEqual([]);
  });

  it("a delete with another user's meal id removes nothing", async () => {
    expect(await deleteMeal(alex, beas)).toBeNull();
    expect(await listMealsForDay(bea, "2026-11-24")).toHaveLength(1);
  });

  it("getMeal reads only the user's own meal", async () => {
    expect((await getMeal(alex, lunch))?.items).toHaveLength(2);
    expect(await getMeal(alex, beas)).toBeNull();
  });

  it("recent meals: newest first, one per name in any case, only the user's", async () => {
    await insertMeal(alex, meal(randomUUID(), { eatenAt: "2026-11-25T12:00:00.000Z", localDate: "2026-11-25", name: "GREEK YOGURT & BERRIES", items: [], source: "search", confidence: null }));
    expect((await recentMeals(alex)).map((m) => m.name)).toEqual(["GREEK YOGURT & BERRIES", "Chicken burrito bowl"]);
    expect((await recentMeals(alex, 1)).map((m) => m.name)).toEqual(["GREEK YOGURT & BERRIES"]);
    expect((await recentMeals(bea)).map((m) => m.name)).toEqual(["Chicken burrito bowl"]);
  });

  it("delete hands back the meal with its items; inserting it again restores both", async () => {
    const removed = await deleteMeal(alex, lunch);
    expect(removed).toEqual(meal(lunch));
    expect((await q("select count(*)::int as n from meal_items where meal_id = $1", [lunch]))[0]).toEqual({ n: 0 });
    expect(await insertMeal(alex, removed!)).toBe("inserted");
    expect(await insertMeal(alex, removed!)).toBe("exists");
    expect((await q("select count(*)::int as n from meal_items where meal_id = $1", [lunch]))[0]).toEqual({ n: 2 });
    expect((await listMealsForDay(alex, "2026-11-24")).map((m) => m.name)).toContain("Chicken burrito bowl");
  });
});

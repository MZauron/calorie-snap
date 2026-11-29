import { describe, expect, it } from "vitest";
import { addMeal, scale, type AddMealStore } from "./add-meal";
import type { MealSnapshot } from "./meals";

const ALEX = "aaaaaaaa-0000-4000-8000-000000000001";
const BEA = "bbbbbbbb-0000-4000-8000-000000000002";
const ZONE = "America/Toronto";
const LUNCHTIME = new Date("2026-11-24T17:30:00Z"); // 12:30 in Toronto
const LATE = new Date("2026-11-25T03:30:00Z"); // 22:30 on Nov 24 in Toronto
let ids = 0;
const newId = () => `00000000-0000-4000-8000-${String(++ids).padStart(12, "0")}`;

function store(previous: { userId: string; meal: MealSnapshot }[] = []) {
  const saved: { userId: string; meal: MealSnapshot }[] = [];
  const s: AddMealStore & { saved: typeof saved } = {
    saved,
    getMeal: async (userId, id) => previous.find((p) => p.userId === userId && p.meal.id === id)?.meal ?? null,
    insertMeal: async (userId, meal) => {
      saved.push({ userId, meal });
      return "inserted";
    },
  };
  return s;
}

describe("addMeal from the built-in list", () => {
  it("takes the numbers from the catalogue, scaled by the portion, on the user's day, with the meal type by time", async () => {
    const s = store();
    const result = await addMeal(s, ALEX, { kind: "catalog", foodId: "an-apple", portion: 1.5 }, LUNCHTIME, ZONE, newId);
    expect(result.decision.ok).toBe(true);
    expect(s.saved).toHaveLength(1);
    expect(s.saved[0]!.userId).toBe(ALEX);
    expect(s.saved[0]!.meal).toMatchObject({
      name: "An apple",
      kcal: 143,
      protein: 0.8,
      carbs: 37.5,
      fat: 0.5,
      portion: 1.5,
      source: "search",
      mealType: "lunch",
      localDate: "2026-11-24",
      eatenAt: LUNCHTIME.toISOString(),
      confidence: null,
      items: [{ position: 0, name: "An apple", amount: "1.5 × 1 medium", kcal: 143, origin: "catalog" }],
    });
  });
  it("meal type by time (CS-16, Q15): 22:30 in Toronto is a snack on that day; a choice on the card wins", async () => {
    const s = store();
    await addMeal(s, ALEX, { kind: "catalog", foodId: "an-apple", portion: 1 }, LATE, ZONE, newId);
    await addMeal(s, ALEX, { kind: "catalog", foodId: "an-apple", portion: 1, mealType: "dinner" }, LATE, ZONE, newId);
    expect(s.saved.map((x) => [x.meal.mealType, x.meal.localDate])).toEqual([
      ["snack", "2026-11-24"],
      ["dinner", "2026-11-24"],
    ]);
  });
  it("refuses an unknown food and a portion off the steps (CS-15: 0.25 to 3 in quarters)", async () => {
    const s = store();
    expect((await addMeal(s, ALEX, { kind: "catalog", foodId: "unicorn-steak", portion: 1 }, LUNCHTIME, ZONE, newId)).decision.errors).toEqual([
      { code: "MEAL_INVALID", field: "foodId" },
    ]);
    for (const portion of [0, 1.1, 3.25]) {
      expect((await addMeal(s, ALEX, { kind: "catalog", foodId: "an-apple", portion }, LUNCHTIME, ZONE, newId)).decision.errors).toEqual([
        { code: "MEAL_INVALID", field: "portion" },
      ]);
    }
    expect(s.saved).toEqual([]);
  });
});

describe("portion maths", () => {
  it("scales kcal to the unit and macros to 0.1 g", () => {
    expect(scale({ kcal: 95, protein: 0.5, carbs: 25, fat: 0.3 }, 0.25)).toEqual({ kcal: 24, protein: 0.1, carbs: 6.3, fat: 0.1 });
    expect(scale({ kcal: 480, protein: 42, carbs: 45, fat: 14 }, 3)).toEqual({ kcal: 1440, protein: 126, carbs: 135, fat: 42 });
    expect(scale({ kcal: 240, protein: 10, carbs: 27, fat: 10 }, 1.75)).toEqual({ kcal: 420, protein: 17.5, carbs: 47.3, fat: 17.5 });
  });
});

describe("quick add (CS-19)", () => {
  const quick = (name: string, kcal: number, portion = 1) => ({ kind: "quick", name, kcal, portion }) as const;
  it("saves a name and kcal with no macros", async () => {
    const s = store();
    expect((await addMeal(s, ALEX, quick("  Mom's   soup ", 350), LUNCHTIME, ZONE, newId)).decision.ok).toBe(true);
    expect(s.saved[0]!.meal).toMatchObject({ name: "Mom's soup", kcal: 350, protein: 0, carbs: 0, fat: 0, source: "quick_add", items: [] });
  });
  it("refuses 0 kcal, a fraction of a kcal, over 5000, an empty or too long name", async () => {
    const s = store();
    const errors = async (input: ReturnType<typeof quick>) => (await addMeal(s, ALEX, input, LUNCHTIME, ZONE, newId)).decision.errors;
    expect(await errors(quick("Snack", 0))).toEqual([{ code: "MEAL_INVALID", field: "kcal" }]);
    expect(await errors(quick("Snack", 12.5))).toEqual([{ code: "MEAL_INVALID", field: "kcal" }]);
    expect(await errors(quick("Feast", 5001))).toEqual([{ code: "MEAL_INVALID", field: "kcal" }]);
    expect(await errors(quick("   ", 100))).toEqual([{ code: "MEAL_INVALID", field: "name" }]);
    expect(await errors(quick("x".repeat(81), 100))).toEqual([{ code: "MEAL_INVALID", field: "name" }]);
    expect(s.saved).toEqual([]);
  });
});

describe("again from a recent meal", () => {
  const previous: MealSnapshot = {
    id: "11111111-0000-4000-8000-000000000001",
    eatenAt: "2026-11-23T17:45:00.000Z",
    localDate: "2026-11-23",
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
    items: [{ position: 0, name: "Burrito bowl", amount: "1 bowl", kcal: 620, protein: 42, carbs: 68, fat: 18, origin: "model" }],
  };
  it("copies the user's own meal as a new one, today, without the photo's confidence", async () => {
    const s = store([{ userId: ALEX, meal: previous }]);
    const result = await addMeal(s, ALEX, { kind: "recent", mealId: previous.id }, LUNCHTIME, ZONE, newId);
    expect(result.decision.ok).toBe(true);
    expect(s.saved[0]!.meal).toMatchObject({ name: "Chicken burrito bowl", kcal: 620, source: "recent", confidence: null, note: "Cooked in oil", localDate: "2026-11-24", items: previous.items });
    expect(s.saved[0]!.meal.id).not.toBe(previous.id);
  });
  it("another user's meal id adds nothing", async () => {
    const s = store([{ userId: BEA, meal: previous }]);
    expect((await addMeal(s, ALEX, { kind: "recent", mealId: previous.id }, LUNCHTIME, ZONE, newId)).decision.errors).toEqual([{ code: "MEAL_INVALID", field: "mealId" }]);
    expect(s.saved).toEqual([]);
  });
});

describe("what the page sends", () => {
  it("is only a hint: numbers or a user id in it are ignored, a malformed request is refused", async () => {
    const s = store();
    await addMeal(s, ALEX, { kind: "catalog", foodId: "an-apple", portion: 1, kcal: 1, userId: BEA, user_id: BEA }, LUNCHTIME, ZONE, newId);
    expect(s.saved[0]).toMatchObject({ userId: ALEX, meal: { kcal: 95 } });
    expect((await addMeal(s, ALEX, { kind: "photo" }, LUNCHTIME, ZONE, newId)).decision.ok).toBe(false);
    expect((await addMeal(s, ALEX, "apple", LUNCHTIME, ZONE, newId)).decision.ok).toBe(false);
  });
});

describe("Log this (Q7)", () => {
  it("adds a meal idea with the built-in numbers, scaled by the portion, as an idea", async () => {
    const s = store();
    expect((await addMeal(s, ALEX, { kind: "idea", ideaId: "chicken-fried-rice", portion: 1, mealType: "dinner", kcal: 1 }, LUNCHTIME, ZONE, newId)).decision.ok).toBe(true);
    expect(s.saved[0]!.meal).toMatchObject({ name: "Light chicken fried rice", kcal: 520, protein: 35, carbs: 60, fat: 14, source: "idea", mealType: "dinner", items: [{ origin: "catalog", amount: "1 serving" }] });
    await addMeal(s, ALEX, { kind: "idea", ideaId: "chicken-fried-rice", portion: 0.5 }, LUNCHTIME, ZONE, newId);
    expect(s.saved[1]!.meal).toMatchObject({ kcal: 260, portion: 0.5, items: [{ amount: "0.5 × 1 serving" }] });
  });
  it("refuses an idea that isn't one", async () => {
    expect((await addMeal(store(), ALEX, { kind: "idea", ideaId: "x", portion: 1 }, LUNCHTIME, ZONE, newId)).decision.errors).toEqual([{ code: "MEAL_INVALID", field: "ideaId" }]);
  });
});

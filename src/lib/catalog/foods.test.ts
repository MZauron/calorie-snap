import { describe, expect, it } from "vitest";
import { ESTIMATE_LIMITS, MEAL_LIMITS } from "@/lib/rules/config";
import { FOODS, POPULAR_FOODS, findFood, foodId } from "./foods";

describe("the built-in food list (Q9)", () => {
  it("has about 300 foods with unique names and ids", () => {
    expect(FOODS.length).toBeGreaterThanOrEqual(290);
    expect(new Set(FOODS.map((f) => f.name.toLowerCase())).size).toBe(FOODS.length);
    expect(new Set(FOODS.map((f) => f.id)).size).toBe(FOODS.length);
    for (const f of FOODS) expect(findFood(f.id)).toBe(f);
  });
  it("every value is within the meal limits (CS-14, CS-19) and names and portions fit their columns", () => {
    for (const f of FOODS) {
      expect(f.name.length, f.name).toBeLessThanOrEqual(MEAL_LIMITS.nameMax);
      expect(f.portion.length, f.name).toBeLessThanOrEqual(ESTIMATE_LIMITS.amountLength);
      expect(f.kcal, f.name).toBeGreaterThanOrEqual(0);
      expect(f.kcal, f.name).toBeLessThanOrEqual(ESTIMATE_LIMITS.itemKcal);
      for (const g of [f.protein, f.carbs, f.fat]) expect(g, f.name).toBeGreaterThanOrEqual(0);
    }
  });
  it("each food's kcal roughly agrees with its macros (4 / 4 / 9), so a typo can't slip in", () => {
    const off = FOODS.filter((f) => !f.alcohol)
      .map((f) => ({ name: f.name, kcal: f.kcal, fromMacros: Math.round(4 * f.protein + 4 * f.carbs + 9 * f.fat) }))
      .filter((f) => Math.abs(f.kcal - f.fromMacros) > Math.max(20, f.kcal * 0.15));
    expect(off).toEqual([]);
  });
  it("Popular foods are the prototype's six, with its numbers", () => {
    expect(POPULAR_FOODS.map((f) => [f.name, f.kcal])).toEqual([
      ["Grilled chicken, quinoa & greens", 480],
      ["An apple", 95],
      ["Greek yogurt, 170 g", 100],
      ["A bowl of oatmeal", 160],
      ["A slice of thin-crust pizza", 240],
      ["Half a turkey sandwich", 220],
    ]);
  });
  it("ids come from the names", () => {
    expect(foodId("Grilled chicken, quinoa & greens")).toBe("grilled-chicken-quinoa-and-greens");
    expect(foodId("Tourtière")).toBe("tourtiere");
  });
});

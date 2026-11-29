import { describe, expect, it } from "vitest";
import { QUICK_FOODS } from "./quick-foods";
import { MEAL_TEMPLATES, findMealTemplate } from "./meals";

describe("the built-in meal ideas", () => {
  it("unique ids, each findable; each kcal roughly agrees with its macros", () => {
    expect(new Set(MEAL_TEMPLATES.map((t) => t.id)).size).toBe(MEAL_TEMPLATES.length);
    for (const t of MEAL_TEMPLATES) expect(findMealTemplate(t.id)).toBe(t);
    const off = MEAL_TEMPLATES.filter((t) => Math.abs(t.kcal - (4 * t.protein + 4 * t.carbs + 9 * t.fat)) > Math.max(20, t.kcal * 0.15)).map((t) => t.name);
    expect(off).toEqual([]);
  });
  it("every quick-chip food has at least one idea", () => {
    const uses = new Set(MEAL_TEMPLATES.flatMap((t) => t.uses));
    expect(QUICK_FOODS.filter((f) => !uses.has(f.toLowerCase()))).toEqual([]);
  });
});

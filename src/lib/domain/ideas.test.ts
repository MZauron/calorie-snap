import { describe, expect, it, vi } from "vitest";
import { MEAL_TEMPLATES } from "@/lib/catalog/meals";
import { fakeIdeasAi } from "@/lib/integrations/ai/ideas";
import { suggestMeals } from "./ideas";

describe("suggestMeals", () => {
  it("sends the model only the liked foods, kcal left and protein left", async () => {
    const ai = { ideas: vi.fn(async () => null) };
    await suggestMeals(ai, { liked: ["Chicken"], kcalLeft: 1030, proteinLeft: 64 });
    expect(ai.ideas).toHaveBeenCalledExactlyOnceWith({ liked: ["Chicken"], kcalLeft: 1030, proteinLeft: 64 });
  });
  it("falls back to the built-in ideas when the AI has none, fails, or answers something unusable", async () => {
    const expected = await suggestMeals(fakeIdeasAi(MEAL_TEMPLATES), { liked: ["Chicken"], kcalLeft: 1030, proteinLeft: 64 });
    for (const ai of [{ ideas: async () => null }, { ideas: async () => Promise.reject(new Error("down")) }, { ideas: async () => [{ name: "<b>x</b>", kcal: "lots" }] }]) {
      expect(await suggestMeals(ai, { liked: ["Chicken"], kcalLeft: 1030, proteinLeft: 64 })).toEqual(expected);
    }
    expect(expected.kind).toBe("ideas");
  });
});

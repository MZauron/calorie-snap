import { describe, expect, it } from "vitest";
import { myDataFile, type MyDataRows } from "./my-data";

const item = { amount: "1 bowl", kcal: 500, protein_g: 42, carbs_g: 68, fat_g: 4 };
const rows: MyDataRows = {
  profile: {
    created_at: "2026-09-29T12:00:00Z", timezone: "America/Toronto", eligible_confirmed_at: null, sex: "male", age_years: 32, age_recorded_on: "2026-09-29",
    height_cm: 178, start_weight_kg: 86, start_date: "2026-09-29", activity: "moderate", goal_weight_kg: null, pace_kg_week: 0.5,
  },
  foods: [{ name: "Rice", created_at: "2026-09-29T12:00:00Z" }],
  meals: [
    {
      eaten_at: "2026-11-24T17:45:00Z", local_date: "2026-11-24", meal_type: "lunch", name: "Bowl", kcal: 620, protein_g: 42, carbs_g: 68, fat_g: 18,
      portion: 1, source: "photo", confidence: 0.87, note: "Cooked in oil", created_at: "2026-11-24T17:46:00Z",
      meal_items: [
        { ...item, position: 1, name: "Second", origin: "adjustment" },
        { ...item, position: 0, name: "First", origin: "model" },
      ],
    },
  ],
  checkIns: [{ measured_on: "2026-11-10", weight_kg: 83.1, created_at: "2026-11-10T12:00:00Z" }],
};

describe("myDataFile (T22)", () => {
  const file = myDataFile(rows, new Date("2026-11-29T12:00:00Z"));
  it("has the profile, foods, meals with items and notes, and check-ins; nothing else", () => {
    expect(Object.keys(file)).toEqual(["app", "exportedAt", "profile", "foods", "meals", "checkIns"]);
    expect(file.profile).toMatchObject({ sex: "male", startWeightKg: 86, goalWeightKg: null, paceKgPerWeek: 0.5 });
    expect(file.foods).toEqual([{ name: "Rice", addedAt: "2026-09-29T12:00:00Z" }]);
    expect(file.meals[0]).toMatchObject({ name: "Bowl", note: "Cooked in oil", confidence: 0.87, day: "2026-11-24" });
    expect(file.meals[0]!.items.map((i) => i.name)).toEqual(["First", "Second"]);
    expect(file.checkIns).toEqual([{ day: "2026-11-10", weightKg: 83.1, addedAt: "2026-11-10T12:00:00Z" }]);
  });
  it("works for someone with nothing yet", () => {
    expect(myDataFile({ profile: null, foods: [], meals: [], checkIns: [] }, new Date(0))).toMatchObject({ profile: null, meals: [] });
  });
});

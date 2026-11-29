// Download my data (T22): the file a person gets. Only their own real data: not the simulated example, and not the scans rows
// (limits and costs). No ids. Pure.
import type { Database } from "@/lib/db/types";

type Tables = Database["public"]["Tables"];
export type ProfileRow = Omit<Tables["profiles"]["Row"], "id" | "demo_mode" | "updated_at">;
export type FoodRow = Pick<Tables["liked_foods"]["Row"], "name" | "created_at">;
export type ItemRow = Omit<Tables["meal_items"]["Row"], "id" | "meal_id" | "user_id">;
export type MealDataRow = Omit<Tables["meals"]["Row"], "id" | "user_id" | "is_demo"> & { meal_items: ItemRow[] };
export type CheckInRow = Pick<Tables["weigh_ins"]["Row"], "measured_on" | "weight_kg" | "created_at">;

export type MyDataRows = { profile: ProfileRow | null; foods: FoodRow[]; meals: MealDataRow[]; checkIns: CheckInRow[] };

const numberOrNull = (n: number | null) => (n === null ? null : Number(n));

export function myDataFile(rows: MyDataRows, now: Date) {
  const p = rows.profile;
  return {
    app: "Calorie Snap",
    exportedAt: now.toISOString(),
    profile: p && {
      createdAt: p.created_at,
      timezone: p.timezone,
      eligibleConfirmedAt: p.eligible_confirmed_at,
      sex: p.sex,
      ageYears: p.age_years,
      ageRecordedOn: p.age_recorded_on,
      heightCm: numberOrNull(p.height_cm),
      startWeightKg: numberOrNull(p.start_weight_kg),
      startDate: p.start_date,
      activity: p.activity,
      goalWeightKg: numberOrNull(p.goal_weight_kg),
      paceKgPerWeek: Number(p.pace_kg_week),
    },
    foods: rows.foods.map((f) => ({ name: f.name, addedAt: f.created_at })),
    meals: rows.meals.map((m) => ({
      eatenAt: m.eaten_at,
      day: m.local_date,
      mealType: m.meal_type,
      name: m.name,
      kcal: m.kcal,
      proteinG: Number(m.protein_g),
      carbsG: Number(m.carbs_g),
      fatG: Number(m.fat_g),
      portion: Number(m.portion),
      source: m.source,
      confidence: numberOrNull(m.confidence),
      note: m.note,
      addedAt: m.created_at,
      items: [...m.meal_items]
        .sort((a, b) => a.position - b.position)
        .map((i) => ({
          name: i.name,
          amount: i.amount,
          kcal: i.kcal,
          proteinG: Number(i.protein_g),
          carbsG: Number(i.carbs_g),
          fatG: Number(i.fat_g),
          origin: i.origin,
        })),
    })),
    checkIns: rows.checkIns.map((c) => ({ day: c.measured_on, weightKg: Number(c.weight_kg), addedAt: c.created_at })),
  };
}

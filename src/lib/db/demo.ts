// The simulated example for a signed-in person (CS-21): its rows are `is_demo = true`, never mixed with real ones, and Start
// fresh deletes only them. Server only; every query is scoped to the user it is given.
import "server-only";
import type { DemoData } from "@/lib/demo/example";
import { startOfDay } from "@/lib/rules/time";
import { adminClient } from "./admin";

/** Start fresh: the example's meals (their items go with them) and check-ins, then demo mode off. Real rows are never touched. */
export async function clearDemo(userId: string): Promise<void> {
  const db = adminClient();
  for (const table of ["meals", "weigh_ins"] as const) {
    const { error } = await db.from(table).delete().eq("user_id", userId).eq("is_demo", true);
    if (error) throw new Error(`${table} demo delete failed: ${error.code}`);
  }
  const { error } = await db.from("profiles").update({ demo_mode: false }).eq("id", userId);
  if (error) throw new Error(`profiles update failed: ${error.code}`);
}

/** Load simulated example: any earlier example is cleared, then its meals and check-ins are written as demo rows. */
export async function loadDemo(userId: string, data: DemoData, zone: string): Promise<void> {
  await clearDemo(userId);
  const db = adminClient();
  const meals = data.meals.map((m) => ({
    user_id: userId,
    eaten_at: new Date(startOfDay(m.date, zone).getTime() + m.minutes * 60_000).toISOString(),
    local_date: m.date,
    meal_type: m.mealType,
    name: m.name,
    kcal: m.kcal,
    protein_g: m.protein,
    carbs_g: m.carbs,
    fat_g: m.fat,
    source: "search" as const,
    is_demo: true,
  }));
  const { error: mealsError } = await db.from("meals").insert(meals);
  if (mealsError) throw new Error(`meals demo insert failed: ${mealsError.code}`);
  const { error: weighError } = await db.from("weigh_ins").insert(data.checkIns.map((c) => ({ user_id: userId, measured_on: c.date, weight_kg: c.kg, is_demo: true })));
  if (weighError) throw new Error(`weigh_ins demo insert failed: ${weighError.code}`);
  const { error } = await db.from("profiles").update({ demo_mode: true }).eq("id", userId);
  if (error) throw new Error(`profiles update failed: ${error.code}`);
}

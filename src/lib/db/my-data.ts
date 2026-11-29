// Everything Download my data needs (T22). Server only; every query is scoped to the user it is given, real rows only.
import "server-only";
import type { MyDataRows } from "@/lib/domain/my-data";
import { adminClient } from "./admin";
import { readAllPages } from "./read-all-pages";

export async function readMyData(userId: string): Promise<MyDataRows> {
  const db = adminClient();
  const [profile, foods, meals, checkIns] = await Promise.all([
    db
      .from("profiles")
      .select(
        "created_at, timezone, eligible_confirmed_at, sex, age_years, age_recorded_on, height_cm, start_weight_kg, start_date, activity, goal_weight_kg, pace_kg_week",
      )
      .eq("id", userId)
      .maybeSingle(),
    readAllPages("liked_foods", (from, to) =>
      db.from("liked_foods").select("name, created_at").eq("user_id", userId).order("created_at").order("id").range(from, to),
    ),
    readAllPages("meals", (from, to) =>
      db
        .from("meals")
        .select(
          "eaten_at, local_date, meal_type, name, kcal, protein_g, carbs_g, fat_g, portion, source, confidence, note, created_at, meal_items(position, name, amount, kcal, protein_g, carbs_g, fat_g, origin)",
        )
        .eq("user_id", userId)
        .eq("is_demo", false)
        .order("eaten_at")
        .order("id")
        .range(from, to),
    ),
    readAllPages("weigh_ins", (from, to) =>
      db.from("weigh_ins").select("measured_on, weight_kg, created_at").eq("user_id", userId).eq("is_demo", false).order("measured_on").range(from, to),
    ),
  ]);
  if (profile.error) throw new Error(`profiles read failed: ${profile.error.code}`);
  return { profile: profile.data, foods, meals, checkIns };
}

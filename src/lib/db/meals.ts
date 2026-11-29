// The meals and meal_items tables (CS-08, CS-19). Server only. Every query is scoped to the user it is given: the service role
// bypasses RLS, so `user_id = userId` is what keeps one person out of another's meals.
import "server-only";
import type { MealRow, MealSnapshot } from "@/lib/domain/meals";
import type { IsoDate } from "@/lib/rules/types";
import { adminClient } from "./admin";

/** The meals of one day in the user's zone (real ones, or the simulated example's), in the order they were eaten. */
export async function listMealsForDay(userId: string, day: IsoDate, demo = false): Promise<MealRow[]> {
  const { data, error } = await adminClient()
    .from("meals")
    .select("id, eaten_at, meal_type, name, kcal, protein_g, carbs_g, fat_g, portion")
    .eq("user_id", userId)
    .eq("is_demo", demo)
    .eq("local_date", day)
    .order("eaten_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw new Error(`meals read failed: ${error.code}`);
  return data.map((m) => ({
    id: m.id,
    eatenAt: m.eaten_at,
    mealType: m.meal_type,
    name: m.name,
    kcal: m.kcal,
    protein: Number(m.protein_g),
    carbs: Number(m.carbs_g),
    fat: Number(m.fat_g),
    portion: Number(m.portion),
  }));
}

const SNAPSHOT_COLUMNS =
  "id, eaten_at, local_date, meal_type, name, kcal, protein_g, carbs_g, fat_g, portion, source, confidence, note, meal_items(position, name, amount, kcal, protein_g, carbs_g, fat_g, origin)";

/** One of THIS user's real meals with its items, or null. */
export async function getMeal(userId: string, mealId: string): Promise<MealSnapshot | null> {
  const { data: meal, error } = await adminClient()
    .from("meals")
    .select(SNAPSHOT_COLUMNS)
    .eq("user_id", userId)
    .eq("is_demo", false)
    .eq("id", mealId)
    .maybeSingle();
  if (error) throw new Error(`meals read failed: ${error.code}`);
  if (!meal) return null;
  return {
    id: meal.id,
    eatenAt: new Date(meal.eaten_at).toISOString(),
    localDate: meal.local_date,
    mealType: meal.meal_type,
    name: meal.name,
    kcal: meal.kcal,
    protein: Number(meal.protein_g),
    carbs: Number(meal.carbs_g),
    fat: Number(meal.fat_g),
    portion: Number(meal.portion),
    source: meal.source,
    confidence: meal.confidence === null ? null : Number(meal.confidence),
    note: meal.note,
    items: meal.meal_items
      .map((i) => ({
        position: i.position,
        name: i.name,
        amount: i.amount,
        kcal: i.kcal,
        protein: Number(i.protein_g),
        carbs: Number(i.carbs_g),
        fat: Number(i.fat_g),
        origin: i.origin,
      }))
      .sort((a, b) => a.position - b.position),
  };
}

export async function deleteMeal(userId: string, mealId: string): Promise<MealSnapshot | null> {
  const meal = await getMeal(userId, mealId);
  if (!meal) return null;
  const { error } = await adminClient().from("meals").delete().eq("user_id", userId).eq("id", mealId);
  if (error) throw new Error(`meals delete failed: ${error.code}`);
  return meal;
}

/** "Or log a recent meal": the user's last `limit` real meals with different names (any case), newest first. */
export async function recentMeals(userId: string, limit = 10, demo = false): Promise<MealRow[]> {
  const { data, error } = await adminClient()
    .from("meals")
    .select("id, eaten_at, meal_type, name, kcal, protein_g, carbs_g, fat_g")
    .eq("user_id", userId)
    .eq("is_demo", demo)
    .order("eaten_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(`meals read failed: ${error.code}`);
  const seen = new Set<string>();
  const recent: MealRow[] = [];
  for (const m of data) {
    const key = m.name.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    recent.push({ id: m.id, eatenAt: m.eaten_at, mealType: m.meal_type, name: m.name, kcal: m.kcal, protein: Number(m.protein_g), carbs: Number(m.carbs_g), fat: Number(m.fat_g) });
    if (recent.length === limit) break;
  }
  return recent;
}

export async function insertMeal(userId: string, meal: MealSnapshot): Promise<"inserted" | "exists"> {
  const db = adminClient();
  const { error } = await db.from("meals").insert({
    id: meal.id,
    user_id: userId,
    eaten_at: meal.eatenAt,
    local_date: meal.localDate,
    meal_type: meal.mealType,
    name: meal.name,
    kcal: meal.kcal,
    protein_g: meal.protein,
    carbs_g: meal.carbs,
    fat_g: meal.fat,
    portion: meal.portion,
    source: meal.source,
    confidence: meal.confidence,
    note: meal.note,
  });
  if (error?.code === "23505") return "exists";
  if (error) throw new Error(`meals insert failed: ${error.code}`);
  if (meal.items.length) {
    const { error: itemsError } = await db.from("meal_items").insert(
      meal.items.map((i) => ({
        meal_id: meal.id,
        user_id: userId,
        position: i.position,
        name: i.name,
        amount: i.amount,
        kcal: i.kcal,
        protein_g: i.protein,
        carbs_g: i.carbs,
        fat_g: i.fat,
        origin: i.origin,
      })),
    );
    if (itemsError) {
      // Never leave a meal without the items it had: take it out again and report the failure.
      await db.from("meals").delete().eq("user_id", userId).eq("id", meal.id);
      throw new Error(`meal_items insert failed: ${itemsError.code}`);
    }
  }
  return "inserted";
}

/** Q18: a new portion (with its scaled totals) or meal type for one of THIS user's meals. */
export async function updateMeal(
  userId: string,
  mealId: string,
  change: { portion: number; mealType: MealSnapshot["mealType"]; kcal: number; protein: number; carbs: number; fat: number },
): Promise<void> {
  const { error } = await adminClient()
    .from("meals")
    .update({ portion: change.portion, meal_type: change.mealType, kcal: change.kcal, protein_g: change.protein, carbs_g: change.carbs, fat_g: change.fat })
    .eq("user_id", userId)
    .eq("id", mealId);
  if (error) throw new Error(`meals update failed: ${error.code}`);
}

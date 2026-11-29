// Meals on Today (CS-08, CS-19): list the day's meals, remove one (×) and put it back (Undo). The rules decide, then the
// repository passed in writes; every call is scoped to the signed-in user.
import { z } from "zod";
import { ESTIMATE_LIMITS, MEAL_LIMITS } from "@/lib/rules/config";
import { canEditMeal, checkMeal } from "@/lib/rules/meals";
import { isIsoDate } from "@/lib/rules/time";
import { decide, refuse, type Decision, type IsoDate, type MealType } from "@/lib/rules/types";

export type MealRow = {
  id: string;
  eatenAt: string;
  mealType: MealType;
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  /** The portion it was logged at (the day detail's editor starts from it). */
  portion?: number;
};

const item = z.object({
  position: z.number().int().min(0).max(49),
  name: z.string().trim().min(1).max(80),
  amount: z.string().max(40).nullable(),
  kcal: z.number().int().min(0).max(ESTIMATE_LIMITS.itemKcal),
  protein: z.number().min(0).max(ESTIMATE_LIMITS.itemMacroG),
  carbs: z.number().min(0).max(ESTIMATE_LIMITS.itemMacroG),
  fat: z.number().min(0).max(ESTIMATE_LIMITS.itemMacroG),
  origin: z.enum(["model", "swap", "added", "adjustment", "catalog"]),
});

/** Everything needed to put a removed meal back exactly as it was. */
export const mealSnapshotSchema = z.object({
  id: z.uuid(),
  eatenAt: z.iso.datetime({ offset: true }),
  localDate: z.string().refine(isIsoDate),
  mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]),
  name: z.string().trim().min(1).max(MEAL_LIMITS.nameMax),
  kcal: z.number().int(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  portion: z.number(),
  source: z.enum(["photo", "search", "recent", "quick_add", "idea"]),
  confidence: z.number().min(0).max(1).nullable(),
  note: z.string().max(200).nullable(),
  items: z.array(item).max(ESTIMATE_LIMITS.items),
});
export type MealSnapshot = z.infer<typeof mealSnapshotSchema>;

export type MealStore = {
  /** Removes one of THIS user's meals (its items go with it) and returns it as it was; null when it isn't theirs or isn't there. */
  deleteMeal(userId: string, mealId: string): Promise<MealSnapshot | null>;
  /** Inserts the meal and its items for this user; "exists" when the id is already there (Undo tapped twice). */
  insertMeal(userId: string, meal: MealSnapshot): Promise<"inserted" | "exists">;
};

const mealId = z.uuid();

/** × on a row. The id comes from the page, so it is only a hint: only this user's meal can go. */
export async function removeMeal(store: MealStore, userId: string, rawId: string): Promise<MealSnapshot | null> {
  const id = mealId.safeParse(rawId);
  if (!id.success) return null;
  return store.deleteMeal(userId, id.data);
}

/**
 * Undo. The snapshot comes back from the page, so it is checked again: its shape, CS-19's limits, a confidence only on a photo
 * meal, and its day within the edit window (Q18). It is saved for the signed-in user, whatever the page says.
 */
export async function restoreMeal(store: MealStore, userId: string, raw: unknown, today: IsoDate): Promise<Decision> {
  const parsed = mealSnapshotSchema.safeParse(raw);
  if (!parsed.success) return refuse({ code: "MEAL_INVALID" });
  const meal = parsed.data;
  const decision = checkMeal({ name: meal.name, kcal: meal.kcal, protein: meal.protein, carbs: meal.carbs, fat: meal.fat, portion: meal.portion, source: meal.source });
  if (!decision.ok) return decision;
  if (meal.confidence !== null && meal.source !== "photo") return refuse({ code: "MEAL_INVALID", field: "confidence" });
  if (!canEditMeal(meal.localDate, today)) return refuse({ code: "MEAL_INVALID", field: "localDate" });
  await store.insertMeal(userId, meal);
  return decide([]);
}

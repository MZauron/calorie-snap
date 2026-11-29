// Changing a logged meal's portion or meal type (Q18 default): today and the past 7 days. The meal is the user's own; its
// totals scale with the portion; CS-19 checks the result.
import { z } from "zod";
import { roundTo } from "@/lib/rules/config";
import { snapPortion } from "@/lib/rules/estimate";
import { canEditMeal, checkMeal } from "@/lib/rules/meals";
import { refuse, type Decision, type IsoDate, type MealType } from "@/lib/rules/types";
import type { MealSnapshot } from "./meals";

export type EditMealStore = {
  getMeal(userId: string, mealId: string): Promise<MealSnapshot | null>;
  updateMeal(userId: string, mealId: string, change: { portion: number; mealType: MealType; kcal: number; protein: number; carbs: number; fat: number }): Promise<void>;
};

const input = z.object({ mealId: z.uuid(), portion: z.number(), mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]) });

export async function editMeal(store: EditMealStore, userId: string, raw: unknown, today: IsoDate): Promise<Decision> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return refuse({ code: "MEAL_INVALID" });
  const meal = await store.getMeal(userId, parsed.data.mealId);
  if (!meal || !canEditMeal(meal.localDate, today)) return refuse({ code: "MEAL_INVALID", field: "mealId" });
  const portion = parsed.data.portion;
  if (snapPortion(portion) !== portion) return refuse({ code: "MEAL_INVALID", field: "portion" });
  const ratio = portion / meal.portion;
  const change = {
    portion,
    mealType: parsed.data.mealType,
    kcal: Math.round(meal.kcal * ratio),
    protein: roundTo(meal.protein * ratio, 0.1),
    carbs: roundTo(meal.carbs * ratio, 0.1),
    fat: roundTo(meal.fat * ratio, 0.1),
  };
  const decision = checkMeal({ name: meal.name, ...change, source: meal.source });
  if (!decision.ok) return decision;
  await store.updateMeal(userId, meal.id, change);
  return decision;
}

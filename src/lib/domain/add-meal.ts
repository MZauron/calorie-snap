// Adding a meal (T10, CS-16, CS-19): from the built-in list, by quick add, or again from a recent meal. The page says only
// WHAT to add (a food id, or a name and kcal, or a meal id) and how much; the numbers come from the catalogue or the user's own
// meal here, the rules check them, and the meal is saved for the signed-in user on their day.
import { z } from "zod";
import { findFood, type CatalogFood } from "@/lib/catalog/foods";
import { findMealTemplate } from "@/lib/catalog/meals";
import { roundTo } from "@/lib/rules/config";
import { checkMeal } from "@/lib/rules/meals";
import { localDate } from "@/lib/rules/time";
import { mealTypeAt } from "@/lib/rules/today";
import { decide, refuse, type Decision, type MealType } from "@/lib/rules/types";
import type { MealSnapshot, MealStore } from "./meals";

const mealType = z.enum(["breakfast", "lunch", "dinner", "snack"]).optional();
export const addMealInputSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("catalog"), foodId: z.string().max(100), portion: z.number(), mealType }),
  z.object({ kind: z.literal("quick"), name: z.string().max(200), kcal: z.number(), portion: z.number(), mealType }),
  z.object({ kind: z.literal("recent"), mealId: z.uuid(), mealType }),
  z.object({ kind: z.literal("idea"), ideaId: z.string().max(60), portion: z.number(), mealType }),
]);
export type AddMealInput = z.infer<typeof addMealInputSchema>;

export type AddMealStore = Pick<MealStore, "insertMeal"> & { getMeal(userId: string, mealId: string): Promise<MealSnapshot | null> };

export type Scaled = { kcal: number; protein: number; carbs: number; fat: number };

/** A portion of a food (CS-15): kcal to the unit, macros to 0.1 g. */
export function scale(base: Scaled, portion: number): Scaled {
  return {
    kcal: Math.round(base.kcal * portion),
    protein: roundTo(base.protein * portion, 0.1),
    carbs: roundTo(base.carbs * portion, 0.1),
    fat: roundTo(base.fat * portion, 0.1),
  };
}

/** "1 medium" at 1×, "1.5 × 1 medium" otherwise (meal_items.amount, 40 characters). */
export const amountFor = (food: Pick<CatalogFood, "portion">, portion: number) => (portion === 1 ? food.portion : `${portion} × ${food.portion}`).slice(0, 40);

export async function addMeal(
  store: AddMealStore,
  userId: string,
  raw: unknown,
  now: Date,
  zone: string,
  newId: () => string = () => crypto.randomUUID(),
): Promise<{ decision: Decision; mealId?: string }> {
  const parsed = addMealInputSchema.safeParse(raw);
  if (!parsed.success) return { decision: refuse({ code: "MEAL_INVALID" }) };
  const input = parsed.data;
  const type: MealType = input.mealType ?? mealTypeAt(now, zone);
  const base = { id: newId(), eatenAt: now.toISOString(), localDate: localDate(now, zone), mealType: type, confidence: null, note: null };

  let meal: MealSnapshot;
  if (input.kind === "catalog") {
    const food = findFood(input.foodId);
    if (!food) return { decision: refuse({ code: "MEAL_INVALID", field: "foodId" }) };
    const totals = scale(food, input.portion);
    meal = {
      ...base,
      name: food.name,
      ...totals,
      portion: input.portion,
      source: "search",
      items: [{ position: 0, name: food.name, amount: amountFor(food, input.portion), ...totals, origin: "catalog" }],
    };
  } else if (input.kind === "quick") {
    const name = input.name.replace(/\s+/g, " ").trim();
    meal = { ...base, name, ...scale({ kcal: input.kcal, protein: 0, carbs: 0, fat: 0 }, input.portion), portion: input.portion, source: "quick_add", items: [] };
    // Quick add's own rule: the kcal typed must be a whole number of at least 1 (CS-19), before the portion.
    if (!Number.isInteger(input.kcal)) return { decision: refuse({ code: "MEAL_INVALID", field: "kcal" }) };
  } else if (input.kind === "idea") {
    // Q7: Log this. The numbers come from the built-in idea, never from the page.
    const idea = findMealTemplate(input.ideaId);
    if (!idea) return { decision: refuse({ code: "MEAL_INVALID", field: "ideaId" }) };
    const totals = scale(idea, input.portion);
    meal = {
      ...base,
      name: idea.name,
      ...totals,
      portion: input.portion,
      source: "idea",
      items: [{ position: 0, name: idea.name, amount: amountFor({ portion: "1 serving" }, input.portion), ...totals, origin: "catalog" }],
    };
  } else {
    const previous = await store.getMeal(userId, input.mealId);
    if (!previous) return { decision: refuse({ code: "MEAL_INVALID", field: "mealId" }) };
    meal = {
      ...base,
      name: previous.name,
      kcal: previous.kcal,
      protein: previous.protein,
      carbs: previous.carbs,
      fat: previous.fat,
      portion: previous.portion,
      source: "recent",
      note: previous.note,
      items: previous.items,
    };
  }

  const decision = checkMeal({ name: meal.name, kcal: meal.kcal, protein: meal.protein, carbs: meal.carbs, fat: meal.fat, portion: meal.portion, source: meal.source });
  if (!decision.ok) return { decision };
  await store.insertMeal(userId, meal);
  return { decision: decide([]), mealId: meal.id };
}

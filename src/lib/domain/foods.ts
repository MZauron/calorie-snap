// The food list (CS-18): the rules decide, then the repository passed in writes. Used by Start (T07) and the Foods tab (T19).
import { z } from "zod";
import { checkNewFood, cleanFoodName } from "@/lib/rules/foods";
import { decide, refuse, type Decision } from "@/lib/rules/types";

export type FoodStore = {
  listFoods(userId: string): Promise<{ id: string; name: string }[]>;
  insertFood(userId: string, name: string): Promise<"added" | "duplicate">;
  deleteFood(userId: string, foodId: string): Promise<void>;
};

/** Adds a food to the signed-in user's list. On success, `name` is what was saved ("Greek yogurt"). */
export async function addFood(store: FoodStore, userId: string, raw: string): Promise<{ decision: Decision; name?: string }> {
  const existing = (await store.listFoods(userId)).map((f) => f.name);
  const decision = checkNewFood(raw, existing);
  if (!decision.ok) return { decision };
  const name = cleanFoodName(raw);
  if ((await store.insertFood(userId, name)) === "duplicate") return { decision: refuse({ code: "FOOD_DUPLICATE", field: "name" }) };
  return { decision: decide([]), name };
}

const foodId = z.uuid();

/**
 * Removes a food from the signed-in user's list. The id comes from the page, so it is only a hint: the repository deletes it only
 * when it is this user's, and anything that isn't an id is ignored.
 */
export async function removeFood(store: FoodStore, userId: string, rawId: string): Promise<void> {
  const id = foodId.safeParse(rawId);
  if (!id.success) return;
  await store.deleteFood(userId, id.data);
}

"use server";
// Add and remove on the food list (CS-18), shared by Start (T07) and the Foods tab (T19). Only the food's name, or the id of the
// food to remove, is read from the form: whose list it is comes from the session.

import { revalidatePath } from "next/cache";
import { requireEditableUser } from "@/lib/auth/require-user";
import * as likedFoods from "@/lib/db/liked-foods";
import { addFood, removeFood } from "@/lib/domain/foods";
import { enCA } from "@/lib/i18n/en-CA";

export type AddFoodState = {
  error?: string;
  added?: string;
  /** What was typed, when it was refused: the box shows it again so it can be fixed (a form is cleared after its action runs). */
  typed?: string;
  /** Changes on every success, so the box clears itself. */
  round: number;
};

const refresh = () => {
  revalidatePath("/start");
  revalidatePath("/foods");
};

export async function addFoodAction(previous: AddFoodState, form: FormData): Promise<AddFoodState> {
  const user = await requireEditableUser();
  const typed = String(form.get("name") ?? "");
  const { decision, name } = await addFood(likedFoods, user.id, typed);
  if (!decision.ok) return { round: previous.round, error: enCA.errors[decision.errors[0]!.code], typed: typed.slice(0, 60) };
  refresh();
  return { round: previous.round + 1, added: name };
}

export async function removeFoodAction(form: FormData): Promise<void> {
  const user = await requireEditableUser();
  await removeFood(likedFoods, user.id, String(form.get("foodId") ?? ""));
  refresh();
}

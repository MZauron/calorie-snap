"use server";
// Adding a meal from Scan (T10). The form says what to add and how much; whose meal and its numbers are decided on the server
// (src/lib/domain/add-meal.ts). On success, Today.

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import * as meals from "@/lib/db/meals";
import { getProfile } from "@/lib/db/profiles";
import { addMeal } from "@/lib/domain/add-meal";
import { enCA } from "@/lib/i18n/en-CA";
import { DEFAULT_TIMEZONE } from "@/lib/rules/config";

export type AddMealResult = { error: string } | undefined;

export async function addMealAction(input: unknown): Promise<AddMealResult> {
  const user = await requireUser();
  const zone = (await getProfile(user.id))?.timezone ?? DEFAULT_TIMEZONE;
  const { decision } = await addMeal(meals, user.id, input, new Date(), zone);
  if (!decision.ok) return { error: decision.errors[0]?.code === "MEAL_INVALID" ? enCA.errors.MEAL_INVALID : enCA.scan.addFailed };
  redirect("/today");
}

/** "+" on a recent meal: add it again now. */
export async function addRecentAction(form: FormData): Promise<void> {
  await addMealAction({ kind: "recent", mealId: String(form.get("mealId") ?? "") });
  redirect("/scan");
}

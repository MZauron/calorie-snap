"use server";

import { revalidatePath } from "next/cache";
import { requireEditableUser } from "@/lib/auth/require-user";
import * as meals from "@/lib/db/meals";
import { getProfile } from "@/lib/db/profiles";
import { editMeal } from "@/lib/domain/edit-meal";
import { DEFAULT_TIMEZONE } from "@/lib/rules/config";
import { localDate } from "@/lib/rules/time";

/** Q18: a new portion or meal type for one of the signed-in user's meals of today or the past 7 days. */
export async function editMealAction(input: unknown): Promise<boolean> {
  const user = await requireEditableUser();
  const zone = (await getProfile(user.id))?.timezone ?? DEFAULT_TIMEZONE;
  const decision = await editMeal(meals, user.id, input, localDate(new Date(), zone));
  if (decision.ok) {
    revalidatePath("/today");
    revalidatePath("/progress", "layout");
  }
  return decision.ok;
}

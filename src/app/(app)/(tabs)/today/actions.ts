"use server";
// × and Undo on Today's food log. Whose meal it is comes from the session; the page only says which meal, or hands back the
// removed meal, which is checked again before it is saved (src/lib/domain/meals.ts).

import { revalidatePath } from "next/cache";
import { requireEditableUser, requireUser } from "@/lib/auth/require-user";
import * as meals from "@/lib/db/meals";
import * as profiles from "@/lib/db/profiles";
import { getProfile } from "@/lib/db/profiles";
import { removeMeal, restoreMeal, type MealSnapshot } from "@/lib/domain/meals";
import { syncTimezone } from "@/lib/domain/profile";
import { DEFAULT_TIMEZONE } from "@/lib/rules/config";
import { localDate } from "@/lib/rules/time";

export async function removeMealAction(mealId: string): Promise<MealSnapshot | null> {
  const user = await requireEditableUser();
  const removed = await removeMeal(meals, user.id, String(mealId));
  revalidatePath("/today");
  revalidatePath("/progress", "layout");
  return removed;
}

export async function restoreMealAction(snapshot: unknown): Promise<boolean> {
  const user = await requireEditableUser();
  const zone = (await getProfile(user.id))?.timezone ?? DEFAULT_TIMEZONE;
  const decision = await restoreMeal(meals, user.id, snapshot, localDate(new Date(), zone));
  revalidatePath("/today");
  revalidatePath("/progress", "layout");
  return decision.ok;
}

/** The browser's zone, when it differs from the saved one (a trip, or a long session over a move): a meal's day is the person's day. */
export async function syncTimezoneAction(browserZone: string): Promise<boolean> {
  const user = await requireUser();
  const { changed } = await syncTimezone(profiles, user.id, String(browserZone));
  if (changed) revalidatePath("/today");
  return changed;
}

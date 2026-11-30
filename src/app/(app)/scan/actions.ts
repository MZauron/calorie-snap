"use server";
// Adding a meal from Scan (T10). The form says what to add and how much; whose meal and its numbers are decided on the server
// (src/lib/domain/add-meal.ts). On success, Today.

import { redirect } from "next/navigation";
import { requireEditableUser } from "@/lib/auth/require-user";
import * as meals from "@/lib/db/meals";
import { getProfile } from "@/lib/db/profiles";
import { env } from "@/env";
import * as scans from "@/lib/db/scans";
import { noteAi } from "@/lib/integrations/ai";
import { vision, type Photo } from "@/lib/integrations/vision";
import { addMeal } from "@/lib/domain/add-meal";
import { estimatePhoto, reestimateWithNote, saveEstimate } from "@/lib/domain/scan";
import type { Estimate, FoodValues } from "@/lib/rules/estimate";
import { enCA } from "@/lib/i18n/en-CA";
import { DEFAULT_TIMEZONE } from "@/lib/rules/config";

export type AddMealResult = { error: string } | undefined;

export async function addMealAction(input: unknown): Promise<AddMealResult> {
  const user = await requireEditableUser();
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

// ---------------------------------------------------------------------------
// The photo (T11)
// ---------------------------------------------------------------------------

export type EstimateActionResult = { ok: true; estimate: Estimate } | { ok: false; message: string; code: string };

async function photoFrom(form: FormData): Promise<Photo> {
  const file = form.get("photo");
  if (!(file instanceof File)) return { bytes: new Uint8Array(0), mediaType: "" };
  return { bytes: new Uint8Array(await file.arrayBuffer()), mediaType: file.type };
}

/** The photo in, the estimate out. The photo stays in memory and goes only to the vision integration (Q3). */
export async function estimatePhotoAction(form: FormData): Promise<EstimateActionResult> {
  const user = await requireEditableUser();
  const photo = await photoFrom(form);
  const zone = (await getProfile(user.id))?.timezone ?? DEFAULT_TIMEZONE;
  const result = await estimatePhoto({ scans, vision: vision(), scansPerDay: env.SCANS_PER_DAY }, user.id, photo, new Date(), zone);
  if (result.ok) return result;
  console.info(`[scan] ${result.code}`);
  return { ok: false, code: result.code, message: enCA.errors[result.code] };
}

/** A typed note the rules can't apply: only the photo and the note go to the model. null: keep the note on its own. */
export async function reestimateNoteAction(form: FormData): Promise<FoodValues[] | null> {
  const user = await requireEditableUser();
  const photo = await photoFrom(form);
  const zone = (await getProfile(user.id))?.timezone ?? DEFAULT_TIMEZONE;
  return reestimateWithNote({ scans, ai: noteAi(), scansPerDay: env.SCANS_PER_DAY }, user.id, photo, String(form.get("note") ?? ""), new Date(), zone);
}

/** Add to today from the estimate card. */
export async function saveEstimateAction(estimate: unknown, mealType: string): Promise<AddMealResult> {
  const user = await requireEditableUser();
  const zone = (await getProfile(user.id))?.timezone ?? DEFAULT_TIMEZONE;
  const type = (["breakfast", "lunch", "dinner", "snack"] as const).find((m) => m === mealType);
  const decision = await saveEstimate(meals, user.id, estimate, type, new Date(), zone);
  if (!decision.ok) return { error: enCA.errors.MEAL_INVALID };
  redirect("/today");
}

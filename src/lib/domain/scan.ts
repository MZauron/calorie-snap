// Scan (T11; CS-14, CS-15, CS-19): a photo in, an estimate out; a typed note re-estimated; the corrected estimate saved.
// The photo is passed to the vision integration in memory and never written anywhere (Q3). One scans row per attempt.
import { z } from "zod";
import { NOTE_MAX_LENGTH } from "@/lib/rules/config";
import { checkScanAllowed, estimateTotals, foodValues, parseEstimate, type Estimate, type FoodValues } from "@/lib/rules/estimate";
import { checkMeal } from "@/lib/rules/meals";
import { localDate, startOfDay } from "@/lib/rules/time";
import { mealTypeAt } from "@/lib/rules/today";
import { decide, refuse, type Decision, type ErrorCode, type MealType } from "@/lib/rules/types";
import type { NoteAi } from "@/lib/integrations/ai/types";
import type { Photo, Vision } from "@/lib/integrations/vision/types";
import type { MealSnapshot, MealStore } from "./meals";

/** CS-14 / DESIGN.md "Data access": a photo is at most 5 MB after the browser shrinks it, and an image. */
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export type ScanStore = {
  countScansSince(userId: string, since: Date): Promise<number>;
  recordScan(userId: string, scan: { outcome: "ok" | "low_confidence" | "no_food" | "failed" | "limited"; model: string | null; inputTokens: number | null; outputTokens: number | null }): Promise<void>;
};

export type ScanResult = { ok: true; estimate: Estimate } | { ok: false; code: Extract<ErrorCode, "SCAN_LIMIT" | "NO_FOOD_FOUND" | "ESTIMATE_FAILED"> };

export async function estimatePhoto(
  deps: { scans: ScanStore; vision: Vision; scansPerDay: number },
  userId: string,
  photo: Photo,
  now: Date,
  zone: string,
): Promise<ScanResult> {
  const used = await deps.scans.countScansSince(userId, startOfDay(localDate(now, zone), zone));
  if (!checkScanAllowed(used, deps.scansPerDay).ok) {
    await deps.scans.recordScan(userId, { outcome: "limited", model: null, inputTokens: null, outputTokens: null });
    return { ok: false, code: "SCAN_LIMIT" };
  }
  if (!photo.mediaType.startsWith("image/") || photo.bytes.length === 0 || photo.bytes.length > MAX_PHOTO_BYTES) {
    await deps.scans.recordScan(userId, { outcome: "failed", model: null, inputTokens: null, outputTokens: null });
    return { ok: false, code: "ESTIMATE_FAILED" };
  }
  const result = await deps.vision.estimate(photo).catch(() => ({ ok: false as const, model: null }));
  if (!result.ok) {
    await deps.scans.recordScan(userId, { outcome: "failed", model: result.model, inputTokens: null, outputTokens: null });
    return { ok: false, code: "ESTIMATE_FAILED" };
  }
  const parsed = parseEstimate(result.reply);
  const outcome = parsed.ok ? (parsed.estimate.lowConfidence ? "low_confidence" : "ok") : parsed.code === "NO_FOOD_FOUND" ? "no_food" : "failed";
  await deps.scans.recordScan(userId, { outcome, model: result.model, inputTokens: result.inputTokens, outputTokens: result.outputTokens });
  return parsed.ok ? { ok: true, estimate: parsed.estimate } : { ok: false, code: parsed.code };
}

const food = z.object({
  name: z.string(),
  amount: z.string().nullable(),
  kcal: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
});

/**
 * A typed note the rules can't apply themselves ("no rice"): the model re-estimates from the items and the note only. Its reply
 * is validated like a photo's; null when it couldn't use the note (the note is then kept on its own).
 */
export async function reestimateWithNote(ai: NoteAi, name: string, rawItems: unknown, note: string): Promise<FoodValues[] | null> {
  const items = z.array(food).max(50).safeParse(rawItems);
  const text = note.replace(/\s+/g, " ").trim();
  if (!items.success || !text || text.length > NOTE_MAX_LENGTH) return null;
  const reply = await ai.reestimate({ name: name.slice(0, 80), items: items.data, note: text }).catch(() => null);
  if (!reply) return null;
  const parsed = parseEstimate(reply);
  return parsed.ok ? parsed.estimate.items.map(foodValues) : null;
}

const item = food.extend({ origin: z.enum(["model", "swap", "added", "adjustment", "catalog"]), swap: food.nullable() });
const estimateSchema = z.object({
  name: z.string(),
  confidence: z.number(),
  lowConfidence: z.boolean(),
  items: z.array(item).max(50),
  portion: z.number(),
  chips: z.array(z.enum(["cooked_in_oil", "butter", "extra_cheese", "extra_sauce", "bigger_portion", "smaller_portion", "didnt_finish"])),
  kcalOffset: z.number().int().min(-3000).max(3000),
  notes: z.array(z.string().max(NOTE_MAX_LENGTH)).max(20),
});

/**
 * Add to today from the estimate card. The estimate comes back from the page, so its items are validated and clamped again
 * (CS-14) and the totals are worked out here (CS-15), then CS-19 checks the meal. Saved for the signed-in user on their day.
 */
export async function saveEstimate(
  store: Pick<MealStore, "insertMeal">,
  userId: string,
  raw: unknown,
  mealType: MealType | undefined,
  now: Date,
  zone: string,
  newId: () => string = () => crypto.randomUUID(),
): Promise<Decision> {
  const parsed = estimateSchema.safeParse(raw);
  if (!parsed.success) return refuse({ code: "MEAL_INVALID" });
  const sent = parsed.data;
  // Re-run the model-reply rules over the items as they are now: names trimmed and cut, numbers clamped, at most 50.
  const checked = parseEstimate({ name: sent.name || "Meal", confidence: sent.confidence, items: sent.items.map((i) => ({ ...foodValues(i), amount: i.amount ?? undefined, swap: i.swap ?? undefined })) });
  if (!checked.ok && sent.kcalOffset <= 0) return refuse({ code: "MEAL_INVALID" });
  const items = checked.ok ? checked.estimate.items.map((i, index) => ({ ...i, origin: sent.items[index]!.origin })) : [];
  const estimate: Estimate = { ...sent, name: checked.ok ? checked.estimate.name : sent.name, items, confidence: checked.ok ? checked.estimate.confidence : sent.confidence };
  const totals = estimateTotals(estimate);
  const notes = estimate.notes.join("; ").slice(0, NOTE_MAX_LENGTH);
  const meal: MealSnapshot = {
    id: newId(),
    eatenAt: now.toISOString(),
    localDate: localDate(now, zone),
    mealType: mealType ?? mealTypeAt(now, zone),
    name: estimate.name.replace(/\s+/g, " ").trim().slice(0, 80) || "Meal",
    ...totals,
    portion: estimate.portion,
    source: "photo",
    confidence: estimate.confidence,
    note: notes || null,
    items: estimate.items.slice(0, 50).map((i, position) => ({
      position,
      name: i.name,
      amount: i.amount,
      kcal: i.kcal,
      protein: i.protein,
      carbs: i.carbs,
      fat: i.fat,
      origin: i.origin,
    })),
  };
  const decision = checkMeal({ name: meal.name, kcal: meal.kcal, protein: meal.protein, carbs: meal.carbs, fat: meal.fat, portion: meal.portion, source: "photo" });
  if (!decision.ok) return decision;
  await store.insertMeal(userId, meal);
  return decide([]);
}

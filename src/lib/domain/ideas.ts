// Meal ideas for Today (T18; CS-17): AI first, the built-in templates when it has none or answers something unusable.
import { z } from "zod";
import { MEAL_TEMPLATES } from "@/lib/catalog/meals";
import type { IdeasAi } from "@/lib/integrations/ai/ideas";
import { ESTIMATE_LIMITS } from "@/lib/rules/config";
import { mealIdeas, type IdeasDecision } from "@/lib/rules/ideas";

const candidate = z.object({
  id: z.string().min(1).max(60),
  name: z.string().trim().min(1).max(80),
  kcal: z.number().int().min(0).max(ESTIMATE_LIMITS.mealKcal),
  protein: z.number().min(0).max(300),
  carbs: z.number().min(0).max(300),
  fat: z.number().min(0).max(300),
  uses: z.array(z.string().max(40)).max(10),
});

export async function suggestMeals(ai: IdeasAi, input: { liked: string[]; kcalLeft: number; proteinLeft: number }): Promise<IdeasDecision> {
  const reply = await ai.ideas({ liked: input.liked.slice(0, 100), kcalLeft: input.kcalLeft, proteinLeft: input.proteinLeft }).catch(() => null);
  const parsed = z.array(candidate).min(1).max(100).safeParse(reply);
  return mealIdeas({ templates: parsed.success ? parsed.data : MEAL_TEMPLATES, liked: input.liked, kcalLeft: input.kcalLeft, proteinLeft: input.proteinLeft });
}

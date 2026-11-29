// Meal ideas (CS-17): which ideas fit, in which order, with which tag; and the next one to show (not repeated within the day
// until all are shown). Pure.
import { PROTEIN_TIP_MIN_G } from "./config";

/** CS-17: an idea must be at least this big; under it, "Nothing big left today". */
export const IDEA_MIN_KCAL = 150;

export type IdeaInput = { id: string; name: string; kcal: number; protein: number; carbs: number; fat: number; uses: readonly string[] };
export type IdeaTag = "balanced" | "high_protein" | "light";
export type Idea = IdeaInput & { tag: IdeaTag; liked: string[] };
export type IdeasDecision = { kind: "no_foods" } | { kind: "too_little" } | { kind: "none_fit" } | { kind: "ideas"; ideas: Idea[] };

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/** Does a liked food name this ingredient? "Chicken" and "Chicken breast" name "chicken"; "greek yogurt" names "Greek yogurt". */
function names(liked: string, use: string): boolean {
  const l = norm(liked);
  const u = norm(use);
  return l === u || ` ${l} `.includes(` ${u} `);
}

/** CS-17 tag: High protein when protein is 30% of the kcal or more; Light at 400 kcal or less; else Balanced. */
export function ideaTag(idea: Pick<IdeaInput, "kcal" | "protein">): IdeaTag {
  if (idea.kcal > 0 && (idea.protein * 4) / idea.kcal >= 0.3) return "high_protein";
  if (idea.kcal <= 400) return "light";
  return "balanced";
}

/**
 * CS-17: ideas from the foods the person likes that fit what's left (≤ left and ≥ 150 kcal). With a protein gap (15 g or more
 * left) the most protein per kcal comes first; otherwise the ideas that use the most liked foods. Each says which liked foods
 * it uses, in the person's own words.
 */
export function mealIdeas(input: { templates: readonly IdeaInput[]; liked: readonly string[]; kcalLeft: number; proteinLeft: number }): IdeasDecision {
  if (input.liked.length === 0) return { kind: "no_foods" };
  if (input.kcalLeft < IDEA_MIN_KCAL) return { kind: "too_little" };
  const fits: Idea[] = [];
  for (const t of input.templates) {
    if (t.kcal > input.kcalLeft || t.kcal < IDEA_MIN_KCAL) continue;
    const liked = input.liked.filter((l) => t.uses.some((u) => names(l, u)));
    if (liked.length === 0) continue;
    fits.push({ ...t, tag: ideaTag(t), liked });
  }
  if (fits.length === 0) return { kind: "none_fit" };
  const density = (i: Idea) => (i.protein * 4) / i.kcal;
  const proteinGap = input.proteinLeft >= PROTEIN_TIP_MIN_G;
  fits.sort(
    (a, b) =>
      (proteinGap ? density(b) - density(a) : 0) || b.liked.length - a.liked.length || b.kcal - a.kcal || a.name.localeCompare(b.name),
  );
  return { kind: "ideas", ideas: fits };
}

/** CS-17: the next idea: the first one not shown yet today; once all are shown, start again. */
export function nextIdea(ideas: readonly Idea[], shown: readonly string[]): { idea: Idea; shown: string[] } {
  const fresh = ideas.find((i) => !shown.includes(i.id));
  if (fresh) return { idea: fresh, shown: [...shown, fresh.id] };
  return { idea: ideas[0]!, shown: [ideas[0]!.id] };
}

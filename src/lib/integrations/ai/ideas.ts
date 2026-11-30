// Meal ideas from the AI (CS-17): the model gets the liked foods, kcal left and protein left only, never a name or an id.
// fake: the built-in templates (the rules then pick and order them). live: not built yet (NEXT.md "Later"); it answers null,
// which falls back to the same templates.
import type { MealTemplate } from "@/lib/catalog/meals";

export type IdeasRequest = { liked: string[]; kcalLeft: number; proteinLeft: number };
export interface IdeasAi {
  /** Candidate meals (validated by src/lib/domain/ideas.ts), or null for the built-in ones. */
  ideas(request: IdeasRequest): Promise<unknown | null>;
}

export const fakeIdeasAi = (templates: readonly MealTemplate[]): IdeasAi => ({
  async ideas() {
    return templates;
  },
});

export const liveIdeasAi: IdeasAi = {
  async ideas() {
    return null;
  },
};

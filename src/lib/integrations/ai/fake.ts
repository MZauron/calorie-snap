// The fake note re-estimate: a fixed change (every item 10% smaller), so the flow can be tried and tested without a model.
import type { NoteAi } from "./types";

export const fakeNoteAi: NoteAi = {
  async reestimate({ name, items }) {
    const shrink = (n: number) => Math.round(n * 0.9 * 10) / 10;
    return {
      name,
      confidence: 0.8,
      items: items.map((i) => ({ ...i, kcal: Math.round(i.kcal * 0.9), protein: shrink(i.protein), carbs: shrink(i.carbs), fat: shrink(i.fat) })),
    };
  },
};

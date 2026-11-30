// The fake note re-estimate: the fake photo estimate with every item 10% smaller, so the flow can be tried and tested without a model.
import { FAKE_REPLIES, fakeReplyIndex } from "@/lib/integrations/vision/fake";
import type { NoteAi } from "./types";

export const fakeNoteAi: NoteAi = {
  async reestimate({ photo }) {
    const shrink = (n: unknown) => Math.round(Number(n ?? 0) * 0.9 * 10) / 10;
    const seen = FAKE_REPLIES[fakeReplyIndex(photo.bytes)]!;
    const items = seen.items.map((i) => ({ ...i, kcal: Math.round(Number(i.kcal) * 0.9), protein: shrink(i.protein), carbs: shrink(i.carbs), fat: shrink(i.fat) }));
    return { ok: true, reply: { ...seen, items }, model: "fake", inputTokens: null, outputTokens: null };
  },
};

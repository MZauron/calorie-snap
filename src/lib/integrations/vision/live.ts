// The live photo estimate with the Anthropic API comes with T12. Until then "live" answers that it failed, so the person goes
// to "Add it manually" (CLAUDE.md: every AI feature has a non-AI path).
import type { Vision } from "./types";

export const liveVision: Vision = {
  async estimate() {
    return { ok: false, model: null };
  },
};

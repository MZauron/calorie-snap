// The live note re-estimate comes with T12; until then it can't use a note, and the note is kept on its own.
import type { NoteAi } from "./types";

export const liveNoteAi: NoteAi = {
  async reestimate() {
    return null;
  },
};

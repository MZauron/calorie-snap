// Chooses the note re-estimate by env (AI_MODE). Server only.
import "server-only";
import { env } from "@/env";
import { fakeNoteAi } from "./fake";
import { liveNoteAi } from "./live";
import type { NoteAi } from "./types";

export type { NoteAi, NoteRequest } from "./types";

export const noteAi = (): NoteAi => (env.AI_MODE === "live" ? liveNoteAi : fakeNoteAi);

// Chooses the note re-estimate and the meal ideas by env (AI_MODE). Server only.
import "server-only";
import { env } from "@/env";
import { MEAL_TEMPLATES } from "@/lib/catalog/meals";
import { fakeNoteAi } from "./fake";
import { fakeIdeasAi, liveIdeasAi, type IdeasAi } from "./ideas";
import { liveNoteAi } from "./live";
import type { NoteAi } from "./types";

export type { NoteAi, NoteRequest } from "./types";

export const noteAi = (): NoteAi => (env.AI_MODE === "live" ? liveNoteAi : fakeNoteAi);

export type { IdeasAi, IdeasRequest } from "./ideas";

export const ideasAi = (): IdeasAi => (env.AI_MODE === "live" ? liveIdeasAi : fakeIdeasAi(MEAL_TEMPLATES));

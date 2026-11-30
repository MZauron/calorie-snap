// The live note re-estimate (T12; CS-15): the same request as the photo estimate, with the person's note after the photo.
import { anthropicClient, askForEstimate } from "@/lib/integrations/vision/live";
import type { NoteAi } from "./types";

export const liveNoteAi = (apiKey: string, model: string): NoteAi => {
  const client = anthropicClient(apiKey);
  return { reestimate: ({ photo, note }) => askForEstimate(client, model, photo, note) };
};

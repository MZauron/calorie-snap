// Re-estimating with a typed note ("no rice", "didn't finish the fries"): the photo again and the note, nothing else
// (CLAUDE.md "Privacy"). The photo comes back from the browser, which keeps it in memory while the estimate card is open (Q3).
import type { Photo, VisionResult } from "@/lib/integrations/vision/types";

export type NoteRequest = { photo: Photo; note: string };
export interface NoteAi {
  /** Like a photo estimate: the reply is validated by the rules. */
  reestimate(request: NoteRequest): Promise<VisionResult>;
}

// Re-estimating with a typed note ("no rice", "didn't finish the fries"): the items and the note, never a name or an id.
import type { FoodValues } from "@/lib/rules/estimate";

export type NoteRequest = { name: string; items: FoodValues[]; note: string };
export interface NoteAi {
  /** A reply in the model reply shape (validated by the rules), or null when it couldn't use the note. */
  reestimate(request: NoteRequest): Promise<unknown | null>;
}

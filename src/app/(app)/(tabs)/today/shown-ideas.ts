// The meal ideas shown today are kept in this browser (T18), so a reload doesn't repeat them: ids only. Delete my account
// clears them (T22).
import type { IsoDate } from "@/lib/rules/types";

const PREFIX = "calorie-snap:ideas:";
export const shownIdeasKey = (today: IsoDate) => `${PREFIX}${today}`;

export function forgetShownIdeas(): void {
  try {
    for (const name of Object.keys(window.localStorage)) if (name.startsWith(PREFIX)) window.localStorage.removeItem(name);
  } catch {
    // The browser blocks storage: then nothing was kept.
  }
}

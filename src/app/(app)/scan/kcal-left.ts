// What's left today, for the top of Scan and the review card ("After this you'll have N kcal left"). Server only.
import "server-only";
import { loggedDays } from "@/lib/db/daily-totals";
import { listMealsForDay } from "@/lib/db/meals";
import { computeToday } from "@/lib/domain/today-view";
import { loadPerson } from "../person";

/** kcal left today (negative when over), or null while the profile can't give a daily limit; the zone; and the example flag. */
export async function kcalLeftToday(userId: string): Promise<{ left: number | null; zone: string; demo: boolean }> {
  const person = await loadPerson(userId);
  const { today, demo } = person;
  const [meals, days] = await Promise.all([listMealsForDay(userId, today, demo), loggedDays(userId, person.latest?.date ?? person.startDate ?? today, demo)]);
  const view = computeToday(person.fields, { today, startDate: person.startDate, latestCheckIn: person.latest, loggedDays: days }, meals);
  return { left: view.summary?.left ?? null, zone: person.zone, demo };
}

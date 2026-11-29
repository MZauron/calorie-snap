// What's left today, for the top of Scan and the review card ("After this you'll have N kcal left"). Server only.
import "server-only";
import { loggedDays } from "@/lib/db/daily-totals";
import { listMealsForDay } from "@/lib/db/meals";
import { getFullProfile, getProfile } from "@/lib/db/profiles";
import { latestCheckIn } from "@/lib/db/weigh-ins";
import { profileFieldsFrom } from "@/lib/domain/profile-view";
import { computeToday } from "@/lib/domain/today-view";
import { DEFAULT_TIMEZONE } from "@/lib/rules/config";
import { localDate } from "@/lib/rules/time";

/** kcal left today (negative when over), or null while the profile can't give a daily limit; and the user's zone. */
export async function kcalLeftToday(userId: string): Promise<{ left: number | null; zone: string }> {
  const [stored, profile, checkIn] = await Promise.all([getFullProfile(userId), getProfile(userId), latestCheckIn(userId)]);
  const zone = profile?.timezone ?? DEFAULT_TIMEZONE;
  const today = localDate(new Date(), zone);
  const [meals, days] = await Promise.all([listMealsForDay(userId, today), loggedDays(userId, checkIn?.date ?? stored?.startDate ?? today)]);
  const view = computeToday(profileFieldsFrom(stored, today), { today, startDate: stored?.startDate ?? null, latestCheckIn: checkIn, loggedDays: days }, meals);
  return { left: view.summary?.left ?? null, zone };
}

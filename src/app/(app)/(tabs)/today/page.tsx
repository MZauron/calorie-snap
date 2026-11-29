import { requireUser } from "@/lib/auth/require-user";
import { listMealsForDay } from "@/lib/db/meals";
import { getFullProfile, getProfile } from "@/lib/db/profiles";
import { latestCheckIn } from "@/lib/db/weigh-ins";
import { loggedDays } from "@/lib/db/daily-totals";
import { profileFieldsFrom } from "@/lib/domain/profile-view";
import { DEFAULT_TIMEZONE } from "@/lib/rules/config";
import { localDate } from "@/lib/rules/time";
import { TodayView } from "./TodayView";

// Today (DESIGN.md "Screens"): the date, the ring card, Macros with the protein tip, Meal suggestions (T18), the food log and the
// burn footer. The day is the user's day: local_date = today in their zone (CS-08).
export default async function TodayPage() {
  const user = await requireUser();
  const [stored, profile, checkIn] = await Promise.all([getFullProfile(user.id), getProfile(user.id), latestCheckIn(user.id)]);
  const zone = profile?.timezone ?? DEFAULT_TIMEZONE;
  const today = localDate(new Date(), zone);
  const [meals, days] = await Promise.all([listMealsForDay(user.id, today), loggedDays(user.id, checkIn?.date ?? stored?.startDate ?? today)]);
  return (
    <TodayView
      zone={zone}
      fields={profileFieldsFrom(stored, today)}
      context={{ today, startDate: stored?.startDate ?? null, latestCheckIn: checkIn, loggedDays: days }}
      initialMeals={meals}
    />
  );
}

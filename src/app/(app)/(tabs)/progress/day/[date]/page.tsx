import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { listMealsForDay } from "@/lib/db/meals";
import { getFullProfile, getProfile } from "@/lib/db/profiles";
import { latestCheckIn } from "@/lib/db/weigh-ins";
import { computeDay, dayInRange } from "@/lib/domain/history";
import { computeProfileView, profileFieldsFrom } from "@/lib/domain/profile-view";
import { enCA } from "@/lib/i18n/en-CA";
import { DEFAULT_TIMEZONE } from "@/lib/rules/config";
import { localDate } from "@/lib/rules/time";
import { DayDetail } from "./DayDetail";

// The day detail (DESIGN.md "Screens"; CS-10, CS-12; Q18): only the signed-in person's own day, from their start to today.
// Anything else (another date shape, the future, before the start, no profile) is a 404.
export default async function DayPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const user = await requireUser();
  const [stored, profile, checkIn] = await Promise.all([getFullProfile(user.id), getProfile(user.id), latestCheckIn(user.id)]);
  const zone = profile?.timezone ?? DEFAULT_TIMEZONE;
  const today = localDate(new Date(), zone);
  if (!dayInRange(date, stored?.startDate ?? null, today)) notFound();
  const numbers = computeProfileView(profileFieldsFrom(stored, today), { today, startDate: stored?.startDate ?? null, latestCheckIn: checkIn, loggedDays: [] }).numbers;
  if (!numbers) notFound();
  const meals = await listMealsForDay(user.id, date);
  return (
    <>
      <Link href="/progress" className="flex min-h-touch w-fit items-center font-semibold text-primary">
        {enCA.day.back}
      </Link>
      <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.format.dayTitle(date)}</h1>
      <DayDetail zone={zone} meals={meals} view={computeDay({ numbers, meals, date, today })} />
    </>
  );
}

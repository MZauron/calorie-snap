import Link from "next/link";
import { notFound } from "next/navigation";
import { computeDay, dayInRange } from "@/lib/domain/history";
import { computeProfileView } from "@/lib/domain/profile-view";
import { enCA } from "@/lib/i18n/en-CA";
import { DayDetail } from "../../../../(app)/(tabs)/progress/day/[date]/DayDetail";
import { DEMO_ZONE, demoMealsOn, demoToday } from "../../../data";

export const dynamic = "force-dynamic";

// A day of the simulated example, read-only.
export default async function DemoDayPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const { today, data } = demoToday();
  if (!dayInRange(date, data.startDate, today)) notFound();
  const numbers = computeProfileView(data.fields, { today, startDate: data.startDate, latestCheckIn: data.checkIns.at(-1)!, loggedDays: [] }).numbers!;
  const meals = demoMealsOn(data, date);
  return (
    <>
      <Link href="/demo/progress" className="flex min-h-touch w-fit items-center font-semibold text-primary">
        {enCA.day.back}
      </Link>
      <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.format.dayTitle(date)}</h1>
      <DayDetail zone={DEMO_ZONE} meals={meals} view={computeDay({ numbers, meals, date, today })} readOnly />
    </>
  );
}

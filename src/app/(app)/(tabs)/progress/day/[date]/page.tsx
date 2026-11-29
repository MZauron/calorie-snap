import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { listMealsForDay } from "@/lib/db/meals";
import { computeDay, dayInRange } from "@/lib/domain/history";
import { computeProfileView } from "@/lib/domain/profile-view";
import { enCA } from "@/lib/i18n/en-CA";
import { loadPerson } from "../../../../person";
import { DayDetail } from "./DayDetail";

// The day detail (DESIGN.md "Screens"; CS-10, CS-12; Q18): only the signed-in person's own day, from their start to today.
// Anything else (another date shape, the future, before the start, no profile) is a 404.
export default async function DayPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const user = await requireUser();
  const person = await loadPerson(user.id);
  const { today } = person;
  if (!dayInRange(date, person.startDate, today)) notFound();
  const numbers = computeProfileView(person.fields, { today, startDate: person.startDate, latestCheckIn: person.latest, loggedDays: [] }).numbers;
  if (!numbers) notFound();
  const meals = await listMealsForDay(user.id, date, person.demo);
  return (
    <>
      <Link href="/progress" className="flex min-h-touch w-fit items-center font-semibold text-primary">
        {enCA.day.back}
      </Link>
      <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.format.dayTitle(date)}</h1>
      <DayDetail zone={person.zone} meals={meals} view={computeDay({ numbers, meals, date, today })} readOnly={person.demo} />
    </>
  );
}

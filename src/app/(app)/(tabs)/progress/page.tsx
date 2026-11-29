import { requireUser } from "@/lib/auth/require-user";
import { loggedDays } from "@/lib/db/daily-totals";
import { loadPerson } from "../../person";
import { ProgressScreen } from "./ProgressScreen";

// Progress for the signed-in person, or the simulated example while it's showing (CS-21).
export default async function ProgressPage() {
  const user = await requireUser();
  const person = await loadPerson(user.id);
  const days = person.startDate ? await loggedDays(user.id, person.startDate, person.demo) : [];
  return <ProgressScreen fields={person.fields} today={person.today} startDate={person.startDate} checkIns={person.checkIns} days={days} readOnly={person.demo} />;
}

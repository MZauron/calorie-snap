import { requireUser } from "@/lib/auth/require-user";
import { loggedDays } from "@/lib/db/daily-totals";
import { enCA } from "@/lib/i18n/en-CA";
import { loadExampleAction, startFreshAction } from "../../demo-actions";
import { loadPerson } from "../../person";
import { profileFormValues } from "./form-values";
import { ProfileForm } from "./ProfileForm";
import { YourData } from "./YourData";

// Profile (DESIGN.md "Screens"): 1 About you, 2 Your goal, 3 Your daily numbers, Example data, the NEDIC card and the medical line,
// then Your data (T22).
// While the simulated example is showing, its person, read-only (CS-21).
export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ download?: string | string[] }> }) {
  const user = await requireUser();
  const { download } = await searchParams;
  const person = await loadPerson(user.id);
  const { today, demo } = person;
  const anchorDate = person.latest?.date ?? person.startDate ?? today;
  const days = await loggedDays(user.id, anchorDate, demo);
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.profile.title}</h1>
        <p className="text-muted">{enCA.profile.intro}</p>
      </div>
      <ProfileForm
        initial={profileFormValues(person.fields)}
        eligibleConfirmed={demo || !!person.stored?.eligibleConfirmedAt}
        context={{ today, startDate: person.startDate, latestCheckIn: person.latest, loggedDays: days }}
        example={{ showing: demo, load: loadExampleAction, startFresh: startFreshAction }}
        readOnly={demo}
      />
      <YourData demo={demo} problem={download === "wait" || download === "failed" ? download : undefined} />
    </>
  );
}

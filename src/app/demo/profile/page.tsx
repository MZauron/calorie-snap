import { enCA } from "@/lib/i18n/en-CA";
import { profileFormValues } from "../../(app)/(tabs)/profile/form-values";
import { ProfileForm } from "../../(app)/(tabs)/profile/ProfileForm";
import { demoToday } from "../data";

export const dynamic = "force-dynamic";

// Profile in the simulated example: the example person's numbers (2770 / 2220 / 135 g), read-only; sign in to start your own.
export default function DemoProfilePage() {
  const { today, data, days } = demoToday();
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.profile.title}</h1>
        <p className="text-muted">{enCA.profile.intro}</p>
      </div>
      <ProfileForm
        initial={profileFormValues(data.fields)}
        eligibleConfirmed
        context={{ today, startDate: data.startDate, latestCheckIn: data.checkIns.at(-1)!, loggedDays: days }}
        example={{ showing: true }}
        readOnly
      />
    </>
  );
}

import { requireUser } from "@/lib/auth/require-user";
import { loggedDays } from "@/lib/db/daily-totals";
import { getFullProfile, getProfile } from "@/lib/db/profiles";
import { latestCheckIn } from "@/lib/db/weigh-ins";
import { enCA } from "@/lib/i18n/en-CA";
import { DEFAULT_TIMEZONE } from "@/lib/rules/config";
import { ageOn } from "@/lib/rules/numbers";
import { localDate } from "@/lib/rules/time";
import { ProfileForm, type ProfileFormValues } from "./ProfileForm";

// Profile (DESIGN.md "Screens"): 1 About you, 2 Your goal, 3 Your daily numbers, Example data, the NEDIC card and the medical line.
export default async function ProfilePage() {
  const user = await requireUser();
  const [stored, profile, checkIn] = await Promise.all([getFullProfile(user.id), getProfile(user.id), latestCheckIn(user.id)]);
  const today = localDate(new Date(), profile?.timezone ?? DEFAULT_TIMEZONE);
  const anchorDate = checkIn?.date ?? stored?.startDate ?? today;
  const days = await loggedDays(user.id, anchorDate);
  const text = (n: number | null | undefined) => (n == null ? "" : String(n));
  const initial: ProfileFormValues = {
    sex: stored?.sex ?? "",
    ageYears: stored?.ageYears != null && stored.ageRecordedOn ? String(ageOn(stored.ageYears, stored.ageRecordedOn, today)) : "",
    heightCm: text(stored?.heightCm),
    startWeightKg: text(stored?.startWeightKg),
    activity: stored?.activity ?? "moderate",
    goalWeightKg: text(stored?.goalWeightKg),
    pace: String(stored?.pace ?? 0.5),
  };
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.profile.title}</h1>
        <p className="text-muted">{enCA.profile.intro}</p>
      </div>
      <ProfileForm
        initial={initial}
        eligibleConfirmed={!!stored?.eligibleConfirmedAt}
        context={{ today, startDate: stored?.startDate ?? null, latestCheckIn: checkIn, loggedDays: days }}
      />
    </>
  );
}

// What every signed-in screen starts from: the person's zone and day, and their profile and check-ins, or the simulated
// example's while it is showing (CS-21: its rows are `is_demo`, its body is the example person's). Server only.
import "server-only";
import { getFullProfile, getProfile } from "@/lib/db/profiles";
import { listCheckIns } from "@/lib/db/weigh-ins";
import { DEMO_FIELDS } from "@/lib/demo/example";
import { profileFieldsFrom, type ProfileFields } from "@/lib/domain/profile-view";
import type { FullProfile } from "@/lib/domain/profile";
import { DEFAULT_TIMEZONE } from "@/lib/rules/config";
import { localDate } from "@/lib/rules/time";
import type { IsoDate } from "@/lib/rules/types";

export type Person = {
  zone: string;
  today: IsoDate;
  /** The simulated example is showing: read `is_demo` rows, change nothing. */
  demo: boolean;
  stored: FullProfile | null;
  fields: ProfileFields;
  startDate: IsoDate | null;
  checkIns: { date: IsoDate; kg: number }[];
  latest: { date: IsoDate; kg: number } | null;
};

export async function loadPerson(userId: string): Promise<Person> {
  const [stored, profile] = await Promise.all([getFullProfile(userId), getProfile(userId)]);
  const zone = profile?.timezone ?? DEFAULT_TIMEZONE;
  const today = localDate(new Date(), zone);
  const demo = !!profile?.demoMode;
  const checkIns = (await listCheckIns(userId, demo)).filter((c) => c.date <= today);
  return {
    zone,
    today,
    demo,
    stored,
    fields: demo ? DEMO_FIELDS : profileFieldsFrom(stored, today),
    // The example starts on its first check-in; a real profile on the day its start weight was saved.
    startDate: demo ? (checkIns[0]?.date ?? today) : (stored?.startDate ?? null),
    checkIns,
    latest: checkIns.at(-1) ?? null,
  };
}

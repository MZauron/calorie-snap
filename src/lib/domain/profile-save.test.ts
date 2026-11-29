import { describe, expect, it } from "vitest";
import { dailyNumbers } from "@/lib/rules/numbers";
import { saveProfile, type FullProfile, type ProfileEditStore, type ProfilePatch } from "./profile";
import { computeProfileView } from "./profile-view";

const TODAY = "2026-11-25";
const NOW = new Date("2026-11-25T15:00:00Z");
const empty: FullProfile = {
  eligibleConfirmedAt: "2026-11-20T10:00:00Z",
  sex: null,
  ageYears: null,
  ageRecordedOn: null,
  heightCm: null,
  startWeightKg: null,
  startDate: null,
  activity: "moderate",
  goalWeightKg: null,
  pace: 0.5,
};

function store(row: FullProfile, latest: { date: string; kg: number } | null = null) {
  const s = {
    row: { ...row },
    patches: [] as ProfilePatch[],
    getFullProfile: async () => s.row,
    latestCheckIn: async () => latest,
    updateProfile: async (_id: string, patch: ProfilePatch) => {
      s.patches.push(patch);
      s.row = { ...s.row, ...patch, eligibleConfirmedAt: patch.eligibleConfirmedAt ?? s.row.eligibleConfirmedAt };
    },
  };
  return s satisfies ProfileEditStore;
}

/** The prototype's person (CS-02a): male, 42, 178 cm, 92 kg, Moderate, goal 82 at 0.5. */
const alex = { sex: "male", ageYears: "42", heightCm: "178", startWeightKg: "92", activity: "moderate", goalWeightKg: "82", pace: "0.5" };
const codes = (r: Awaited<ReturnType<typeof saveProfile>>) => r.decision.errors.map((e) => `${e.code}:${e.field ?? ""}`);

describe("saveProfile: CS-01 and CS-03 refusals save nothing", () => {
  const refused = async (form: Record<string, string>, row: FullProfile = empty, latest: { date: string; kg: number } | null = null) => {
    const s = store(row, latest);
    const result = await saveProfile(s, "u1", form, TODAY, NOW);
    expect(s.patches).toEqual([]);
    return codes(result);
  };
  it("CS-01 a goal without the eligibility confirmation", async () => {
    expect(await refused(alex, { ...empty, eligibleConfirmedAt: null })).toEqual(["NOT_ELIGIBLE:eligible"]);
  });
  it("CS-01 under 18", async () => {
    expect(await refused({ ...alex, ageYears: "17" })).toEqual(["AGE_UNDER_18:ageYears"]);
  });
  it("CS-03 age, height and weight out of range, or not numbers", async () => {
    expect(await refused({ ...alex, ageYears: "101" })).toEqual(["OUT_OF_RANGE:ageYears"]);
    expect(await refused({ ...alex, heightCm: "250" })).toEqual(["OUT_OF_RANGE:heightCm"]);
    expect(await refused({ ...alex, startWeightKg: "20", goalWeightKg: "" })).toEqual(["OUT_OF_RANGE:startWeightKg"]);
    expect(await refused({ ...alex, goalWeightKg: "400" })).toEqual(["OUT_OF_RANGE:goalWeightKg"]);
    expect(await refused({ ...alex, heightCm: "tall" })).toEqual(["OUT_OF_RANGE:heightCm"]);
  });
  it("CS-03 a goal not at least 1 kg below the current weight", async () => {
    expect(await refused({ ...alex, goalWeightKg: "91.5" })).toEqual(["GOAL_NOT_BELOW:goalWeightKg"]);
    expect(await refused({ ...alex, goalWeightKg: "84.5" }, empty, { date: "2026-11-20", kg: 85 })).toEqual(["GOAL_NOT_BELOW:goalWeightKg"]);
  });
  it("CS-03 a goal below a healthy BMI", async () => {
    expect(await refused({ ...alex, goalWeightKg: "58.6" })).toEqual(["GOAL_TOO_LOW:goalWeightKg"]);
  });
  it("the database's rule too: a goal 1 kg under the start weight even after a weigh-in that went up", async () => {
    expect(await refused({ ...alex, goalWeightKg: "91.5" }, empty, { date: "2026-11-20", kg: 95 })).toEqual(["GOAL_NOT_BELOW:goalWeightKg"]);
  });
});

describe("saveProfile: what is saved", () => {
  it("saves the fields, dates the age and the start weight today, and the numbers shown from it equal numbers.ts", async () => {
    const s = store(empty);
    const result = await saveProfile(s, "u1", alex, TODAY, NOW);
    expect(result.decision.ok).toBe(true);
    expect(s.patches).toEqual([
      { sex: "male", ageYears: 42, ageRecordedOn: TODAY, heightCm: 178, startWeightKg: 92, startDate: TODAY, activity: "moderate", goalWeightKg: 82, pace: 0.5 },
    ]);
    const view = computeProfileView(result.saved!, { today: TODAY, startDate: TODAY, latestCheckIn: null, loggedDays: [] });
    expect(view.numbers).toEqual(dailyNumbers({ sex: "male", age: 42, heightCm: 178, currentKg: 92, activity: "moderate", pace: 0.5 }));
    expect(view.numbers).toMatchObject({ burn: 2830, limit: 2280, deficit: 550, protein: 145 });
  });
  it("keeps the age's date when the age shown is the same, and moves it when it changed", async () => {
    const row: FullProfile = { ...empty, sex: "male", ageYears: 41, ageRecordedOn: "2025-11-01", heightCm: 178, startWeightKg: 92, startDate: "2026-11-01" };
    const same = store(row);
    await saveProfile(same, "u1", alex, TODAY, NOW); // 41 a year ago is 42 today
    expect(same.patches[0]).toMatchObject({ ageYears: 41, ageRecordedOn: "2025-11-01", startDate: "2026-11-01" });
    const changed = store(row);
    await saveProfile(changed, "u1", { ...alex, ageYears: "43" }, TODAY, NOW);
    expect(changed.patches[0]).toMatchObject({ ageYears: 43, ageRecordedOn: TODAY });
  });
  it("a person who skipped Start confirms eligibility with the goal", async () => {
    const s = store({ ...empty, eligibleConfirmedAt: null });
    const result = await saveProfile(s, "u1", { ...alex, eligible: "on" }, TODAY, NOW);
    expect(result.decision.ok).toBe(true);
    expect(s.patches[0]).toMatchObject({ goalWeightKg: 82, eligibleConfirmedAt: NOW.toISOString() });
  });
  it("saves a half-filled form (the person is still typing)", async () => {
    const s = store(empty);
    expect((await saveProfile(s, "u1", { sex: "female", ageYears: "", heightCm: "165", activity: "light", pace: "0.5" }, TODAY, NOW)).decision.ok).toBe(true);
    expect(s.patches[0]).toMatchObject({ sex: "female", ageYears: null, ageRecordedOn: null, heightCm: 165, startWeightKg: null, startDate: null });
  });
  it("ignores a pace or activity that isn't an option", async () => {
    const s = store(empty);
    await saveProfile(s, "u1", { ...alex, pace: "3", activity: "athlete" }, TODAY, NOW);
    expect(s.patches[0]).toMatchObject({ pace: 0.5, activity: "moderate" });
  });
});

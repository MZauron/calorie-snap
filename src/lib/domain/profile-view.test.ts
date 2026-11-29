import { describe, expect, it } from "vitest";
import { computeProfileView, type ProfileFields } from "./profile-view";

const alex: ProfileFields = { sex: "male", ageYears: 42, heightCm: 178, startWeightKg: 92, activity: "moderate", goalWeightKg: 82, pace: 0.5 };
const ctx = { today: "2026-11-25", startDate: "2026-11-25", latestCheckIn: null, loggedDays: [] };

describe("computeProfileView", () => {
  it("shows nothing until About you is complete and in range", () => {
    expect(computeProfileView({ ...alex, heightCm: null }, ctx)).toEqual({ numbers: null, estimatedKg: null, timeline: null });
    expect(computeProfileView({ ...alex, ageYears: 17 }, ctx).numbers).toBeNull();
  });
  it("the prototype's person: 2830 / 2280 / 145 g, and 20 weeks to April 14, 2027", () => {
    const v = computeProfileView(alex, ctx);
    expect(v.numbers).toMatchObject({ burn: 2830, limit: 2280, protein: 145, deficit: 550 });
    expect(v.timeline).toEqual({ toLoseKg: 10, weeks: 20, date: "2027-04-14", reached: false });
  });
  it("no timeline for a goal the rules refuse", () => {
    expect(computeProfileView({ ...alex, goalWeightKg: 91.5 }, ctx).timeline).toBeNull();
    expect(computeProfileView({ ...alex, goalWeightKg: 50 }, ctx).timeline).toBeNull();
  });
  it("uses the latest check-in for the numbers and the logged days for the estimated weight", () => {
    const v = computeProfileView(
      { sex: "male", ageYears: 32, heightCm: 178, startWeightKg: 86, activity: "moderate", goalWeightKg: 75, pace: 1 },
      {
        today: "2026-11-25",
        startDate: "2026-09-29",
        latestCheckIn: { date: "2026-11-10", kg: 83.1 },
        loggedDays: Array.from({ length: 14 }, (_, i) => ({ date: `2026-11-${String(10 + i).padStart(2, "0")}`, eaten: 2770 - 715 })),
      },
    );
    expect(v.numbers).toMatchObject({ burn: 2770, paceCap: 0.8, paceCapped: true, limit: 1890, deficit: 880 });
    expect(v.estimatedKg).toBe(81.8);
    expect(v.timeline).toEqual({ toLoseKg: 6.8, weeks: 8.5, date: "2027-01-24", reached: false });
  });
});

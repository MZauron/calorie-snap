import { describe, expect, it, vi } from "vitest";
import { computeProfileView } from "./profile-view";
import { lastWeighIn, lineOfTheDay, recordCheckIn, weighInRows } from "./check-ins";

describe("recordCheckIn (CS-13)", () => {
  it("saves today's weight to 0.1 kg; a second one today goes through the same upsert (one per day)", async () => {
    const store = { upsertCheckIn: vi.fn(async () => {}) };
    expect((await recordCheckIn(store, "u1", " 83,14 ", "2026-11-24")).ok).toBe(true);
    expect((await recordCheckIn(store, "u1", "83.0", "2026-11-24")).ok).toBe(true);
    expect(store.upsertCheckIn.mock.calls).toEqual([
      ["u1", "2026-11-24", 83.1],
      ["u1", "2026-11-24", 83],
    ]);
  });
  it("refuses a weight out of range or not a number, saving nothing", async () => {
    const store = { upsertCheckIn: vi.fn(async () => {}) };
    for (const raw of ["20", "301", "", "heavy"]) expect((await recordCheckIn(store, "u1", raw, "2026-11-24")).errors).toEqual([{ code: "OUT_OF_RANGE", field: "weightKg" }]);
    expect(store.upsertCheckIn).not.toHaveBeenCalled();
  });
  it("CS-02b a new check-in changes the daily numbers: burn 2820 at the start weight, 2770 after 83.1", () => {
    const fields = { sex: "male", ageYears: 32, heightCm: 178, startWeightKg: 86, activity: "moderate", goalWeightKg: 75, pace: 0.5 } as const;
    const ctx = { today: "2026-11-24", startDate: "2026-09-29", loggedDays: [] };
    expect(computeProfileView(fields, { ...ctx, latestCheckIn: null }).numbers).toMatchObject({ burn: 2820, protein: 140 });
    expect(computeProfileView(fields, { ...ctx, latestCheckIn: { date: "2026-11-10", kg: 83.1 } }).numbers).toMatchObject({ burn: 2770, protein: 135, limit: 2220 });
  });
});

describe("the Weigh-ins list", () => {
  const start = { date: "2026-09-29", kg: 86 };
  it("newest first, each with its change; the start weight is 'Start'", () => {
    expect(weighInRows(start, [{ date: "2026-10-20", kg: 84.9 }, { date: "2026-11-10", kg: 83.1 }])).toEqual([
      { date: "2026-11-10", kg: 83.1, change: -1.8, isStart: false },
      { date: "2026-10-20", kg: 84.9, change: -1.1, isStart: false },
      { date: "2026-09-29", kg: 86, change: null, isStart: true },
    ]);
  });
  it("a check-in on the start date is the start (not listed twice)", () => {
    expect(weighInRows(start, [{ date: "2026-09-29", kg: 86 }])).toEqual([{ date: "2026-09-29", kg: 86, change: null, isStart: true }]);
  });
});

describe("the last weigh-in", () => {
  it("is the latest check-in, or the start; asked for after 14 days", () => {
    expect(lastWeighIn({ date: "2026-09-29", kg: 86 }, [{ date: "2026-11-10", kg: 83.1 }], "2026-11-24")).toEqual({ date: "2026-11-10", days: 14, due: true });
    expect(lastWeighIn({ date: "2026-11-20", kg: 86 }, [], "2026-11-24")).toEqual({ date: "2026-11-20", days: 4, due: false });
  });
});

describe("the encouragement line (Q19)", () => {
  it("is the same all day, changes from one day to the next, and stays in range", () => {
    expect(lineOfTheDay("2026-11-24", 12)).toBe(lineOfTheDay("2026-11-24", 12));
    expect(lineOfTheDay("2026-11-25", 12)).toBe((lineOfTheDay("2026-11-24", 12) + 1) % 12);
    expect(lineOfTheDay("2025-06-01", 12)).toBeGreaterThanOrEqual(0);
  });
});

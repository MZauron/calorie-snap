import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/rules/time";
import { chartGeometry } from "./progress-chart";
import { computeProgress } from "./progress-view";

/** The prototype's example person: start 86.0 on Sep 29, check-ins Oct 20 84.9 and Nov 10 83.1, goal 75 at 0.5 kg a week. */
const fields = { sex: "male", ageYears: 32, heightCm: 178, startWeightKg: 86, activity: "moderate", goalWeightKg: 75, pace: 0.5 } as const;
const checkIns = [
  { date: "2026-09-29", kg: 86 },
  { date: "2026-10-20", kg: 84.9 },
  { date: "2026-11-10", kg: 83.1 },
];
// Burn 2770 (from the 83.1 check-in): eating 2055 a day from Nov 10 is a 715 kcal deficit, 10010 kcal by Nov 23 → 81.8.
const days = Array.from({ length: 14 }, (_, i) => ({ date: addDays("2026-11-10", i), eaten: 2055 }));
const ctx = { today: "2026-11-24", startDate: "2026-09-29", checkIns, days };

describe("computeProgress (CS-11)", () => {
  const v = computeProgress(fields, ctx);
  if (v.state !== "ready") throw new Error("fixture");
  it("CS-11a Projected today (the plan line) is 82.0", () => {
    expect(v.planToday).toBe(82);
  });
  it("the tiles and the bar: Start 86.0, Now (est.) 81.8, Goal 75; about −4.2 kg; 38% of the way, 6.8 kg to go; On plan", () => {
    expect([v.start.kg, v.estimatedKg, v.goalKg, v.lostKg]).toEqual([86, 81.8, 75, 4.2]);
    expect(v.progress).toEqual({ percent: 38, toGoKg: 6.8 });
    expect(v.difference).toEqual({ differenceKg: -0.2, status: "on_plan" });
  });
  it("the projection at the real deficit (550): 13.6 weeks, Feb 28, 2027; the average deficit of logged days", () => {
    expect(v.projection).toMatchObject({ weeks: 13.6, date: "2027-02-28" });
    expect(v.averageDeficit).toBe(715);
    expect(v.loggedDays).toBe(14);
    expect(v.enoughData).toBe(true);
  });
  it("needs 3 completed logged days for the chart; today doesn't count", () => {
    const few = computeProgress(fields, { ...ctx, days: [...days.slice(0, 2), { date: "2026-11-24", eaten: 500 }] });
    expect(few.state === "ready" && [few.loggedDays, few.enoughData]).toEqual([2, false]);
  });
  it("incomplete without a goal or a start", () => {
    expect(computeProgress({ ...fields, goalWeightKg: null }, ctx)).toEqual({ state: "incomplete" });
    expect(computeProgress(fields, { ...ctx, startDate: null })).toEqual({ state: "incomplete" });
    expect(computeProgress({ ...fields, heightCm: null }, ctx)).toEqual({ state: "incomplete" });
  });
});

describe("the weight chart's geometry", () => {
  it("draws the same shapes for a fixed data set", () => {
    const v = computeProgress(fields, ctx);
    if (v.state !== "ready") throw new Error("fixture");
    const g = chartGeometry({ start: v.start, goalKg: v.goalKg, planEnd: v.planEnd, today: "2026-11-24", series: v.series, checkIns: v.checkIns, keepGoingTo: v.projection.date });
    expect(g).toMatchSnapshot();
  });
  it("puts the lines where they belong: plan from start to goal, the dots on the check-ins, today between", () => {
    const g = chartGeometry({
      start: { date: "2026-01-01", kg: 80 },
      goalKg: 70,
      planEnd: "2026-01-11",
      today: "2026-01-06",
      series: [
        { date: "2026-01-01", kg: 80 },
        { date: "2026-01-06", kg: 76 },
      ],
      checkIns: [{ date: "2026-01-01", kg: 80 }],
      keepGoingTo: "2026-01-11",
    });
    // 10 days across 291 px from x = 36; 81 kg at the top (y 10), 69 kg at the bottom (y 176).
    expect(g.plan).toBe("M36 23.8 L327 162.2");
    expect(g.todayX).toBe(181.5);
    expect(g.dots).toEqual([{ x: 36, y: 23.8, date: "2026-01-01", kg: 80 }]);
    expect(g.keepGoing).toBe("M181.5 79.2 L327 162.2");
    expect(g.yLabels.map((l) => l.kg)).toEqual([81, 69]);
  });
});

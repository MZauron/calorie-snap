import { describe, expect, it } from "vitest";
import { computeProgress } from "@/lib/domain/progress-view";
import { computeToday } from "@/lib/domain/today-view";
import { computeWeek } from "@/lib/domain/week-view";
import { historyRows } from "@/lib/domain/history";
import { demoDays, demoExample } from "./example";

const today = "2026-11-24";
const data = demoExample(today);
const days = demoDays(data);
const ctx = { today, startDate: data.startDate, latestCheckIn: data.checkIns.at(-1)!, loggedDays: days };

describe("the simulated example (CS-21)", () => {
  it("is the same every time, relative to today", () => {
    expect(demoExample(today)).toEqual(data);
    const later = demoExample("2027-01-10");
    expect(later.meals.map((m) => m.kcal)).toEqual(data.meals.map((m) => m.kcal));
    expect(later.startDate).toBe("2026-11-15");
  });
  it("has the prototype's person, three check-ins and eight weeks of meals", () => {
    expect(data.startDate).toBe("2026-09-29");
    expect(data.checkIns).toEqual([
      { date: "2026-09-29", kg: 86 },
      { date: "2026-10-20", kg: 84.9 },
      { date: "2026-11-10", kg: 83.1 },
    ]);
    expect(days).toHaveLength(57);
    expect(data.meals.every((m) => m.kcal > 0 && m.kcal <= 5000 && m.name.length <= 80)).toBe(true);
  });
  it("Today shows the prototype's numbers: 1030 kcal left, deficit so far 1580, ends near 550, 64 g protein to go", () => {
    const v = computeToday(data.fields, ctx, data.meals.filter((m) => m.date === today));
    expect(v.summary).toMatchObject({ left: 1030, deficitSoFar: 1580, endsNear: 550 });
    expect(v.macros?.protein.toGo).toBe(64);
  });
  it("Progress shows the prototype's numbers: Now (est.) 81.8, Projected today 82.0, On plan, 38%", () => {
    const v = computeProgress(data.fields, { today, startDate: data.startDate, checkIns: data.checkIns, days });
    if (v.state !== "ready") throw new Error("fixture");
    expect([v.estimatedKg, v.planToday, v.difference.status, v.progress.percent]).toEqual([81.8, 82, "on_plan", 38]);
  });
  it("the last week: 5995 kcal over 6 full days; Sunday Too low; a 2-day streak", () => {
    expect(computeWeek({ burn: 2770, limit: 2220, days, today }).full).toEqual({ count: 6, totalDeficit: 5995, kg: 0.78 });
    const { rows, streak } = historyRows({ numbers: { burn: 2770, limit: 2220, minimum: 1500 }, days, startDate: data.startDate, today });
    expect(rows[2]!.status).toBe("too_low");
    expect(streak).toBe(2);
  });
});

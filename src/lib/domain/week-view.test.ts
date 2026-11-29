import { describe, expect, it } from "vitest";
import { computeWeek } from "./week-view";

const today = "2026-11-24"; // a Tuesday
const burn = 2770;
const limit = 2220;
// The prototype's six full days (CS-10a): deficits 1050, 930, 1060, 490, 1345, 1120, then today.
const eaten = [1720, 1840, 1710, 2280, 1425, 1650];
const days = eaten.map((e, i) => ({ date: `2026-11-${18 + i}`, eaten: e })).concat({ date: today, eaten: 1190 });

describe("computeWeek", () => {
  it("CS-10a the last 6 full days: 5995 kcal, about 0.78 kg", () => {
    expect(computeWeek({ burn, limit, days, today }).full).toEqual({ count: 6, totalDeficit: 5995, kg: 0.78 });
  });
  it("seven day chips, Wednesday to today; today shows where it ends at the limit (550)", () => {
    const { chips } = computeWeek({ burn, limit, days, today });
    expect(chips.map((c) => [c.weekday, c.kind === "day" ? c.deficit : c.kind === "today" ? c.endsNear : null])).toEqual([
      [3, 1050],
      [4, 930],
      [5, 1060],
      [6, 490],
      [0, 1345],
      [1, 1120],
      [2, 550],
    ]);
  });
  it("Q13: a day with nothing logged is excluded from the deficit and shows as not logged", () => {
    const missing = days.filter((d) => d.date !== "2026-11-21");
    const week = computeWeek({ burn, limit, days: missing, today });
    expect(week.full).toEqual({ count: 5, totalDeficit: 5995 - 490, kg: 0.71 });
    expect(week.chips[3]).toEqual({ date: "2026-11-21", weekday: 6, kind: "not_logged" });
    expect(week.bars[3]).toEqual({ date: "2026-11-21", eaten: 0, colour: "none" });
  });
  it("the week bars: green under the limit, orange over, none when not logged; the average of logged days", () => {
    const week = computeWeek({ burn, limit, days, today });
    expect(week.bars.map((b) => b.colour)).toEqual(["under", "under", "under", "over", "under", "under", "under"]);
    expect(week.average).toBe(Math.round((1720 + 1840 + 1710 + 2280 + 1425 + 1650 + 1190) / 7));
  });
});

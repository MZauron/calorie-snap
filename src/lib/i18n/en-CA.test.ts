import { describe, expect, it } from "vitest";
import { enCA } from "./en-CA";

describe("en-CA formatters", () => {
  it("Today's date line", () => {
    expect(enCA.format.dayTitle("2026-11-24")).toBe("Tuesday, Nov 24");
    expect(enCA.format.dayTitle("2027-01-01")).toBe("Friday, Jan 1");
  });
  it("the clock, as in the prototype", () => {
    expect([0, 8 * 60 + 10, 12 * 60, 12 * 60 + 45, 22 * 60 + 5, 23 * 60 + 59].map(enCA.format.clock)).toEqual([
      "12:00 AM",
      "8:10 AM",
      "12:00 PM",
      "12:45 PM",
      "10:05 PM",
      "11:59 PM",
    ]);
  });

  it("short dates for the chart and the projection", () => {
    expect(enCA.format.monthDay("2026-09-29")).toBe("Sep 29");
    expect(enCA.format.monthDayYear("2027-03-01")).toBe("Mar 1, 2027");
  });

  it("You like … (CS-17)", () => {
    expect(enCA.today.youLike(["Chicken", "Rice"])).toBe("You like chicken & rice");
    expect(enCA.today.youLike(["Chicken", "Rice", "Greek yogurt"])).toBe("You like chicken, rice & greek yogurt");
    expect(enCA.today.youLike(["Salmon"])).toBe("You like salmon");
  });
});

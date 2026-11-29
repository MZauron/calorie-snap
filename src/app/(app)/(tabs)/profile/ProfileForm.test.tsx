// The prototype's worked numbers (DESIGN.md "Worked numbers") as Profile shows them, rendered to HTML.
import { renderToStaticMarkup as html } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("./actions", () => ({ saveProfileAction: vi.fn() }));
const { ProfileForm } = await import("./ProfileForm");

/** The page's text with tags removed, so assertions read like the screen. */
const screen = (markup: string) => markup.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

const prototype = { sex: "male", ageYears: "42", heightCm: "178", startWeightKg: "92", activity: "moderate", goalWeightKg: "82", pace: "0.5" };
const today = { today: "2026-11-25", startDate: "2026-11-25", latestCheckIn: null, loggedDays: [] };

describe("Profile shows the prototype's worked numbers", () => {
  const text = screen(html(<ProfileForm initial={prototype} eligibleConfirmed context={today} />));
  it("CS-02a You burn 2830 kcal/day", () => {
    expect(text).toContain("You burn 2830 kcal/day");
  });
  it("CS-05a Eat up to 2280 kcal/day, a 550 kcal daily deficit", () => {
    expect(text).toContain("Eat up to 2280 kcal/day");
    expect(text).toContain("That's a 550 kcal daily deficit.");
  });
  it("CS-06a Protein 145 g/day", () => {
    expect(text).toContain("Protein 145 g/day");
  });
  it("CS-07a To lose 10.0 kg; Lose 10.0 kg in about 20 weeks, by April 14, 2027", () => {
    expect(text).toContain("To lose 10.0 kg");
    expect(text).toContain("Lose 10.0 kg in about 20 weeks, by April 14, 2027.");
    expect(text).toContain("Per week. Recommended for most people.");
    expect(text).not.toContain("⚠");
  });
  it("CS-04a 83.1 kg choosing 1 kg: capped at 0.8 with the ⚠ line, limit 1890, deficit 880", () => {
    const capped = screen(
      html(
        <ProfileForm
          initial={{ sex: "male", ageYears: "32", heightCm: "178", startWeightKg: "86", activity: "moderate", goalWeightKg: "75", pace: "1" }}
          eligibleConfirmed
          context={{ today: "2026-11-25", startDate: "2026-09-29", latestCheckIn: { date: "2026-11-10", kg: 83.1 }, loggedDays: [] }}
        />,
      ),
    );
    expect(capped).toContain("1 kg*");
    expect(capped).toContain("* Capped at 0.8 kg for you, about 1% of your body weight, to protect muscle.");
    expect(capped).toContain("⚠ Pace limited to 0.8 kg a week, about 1% of your body weight. Faster loss tends to cost muscle.");
    expect(capped).toContain("Eat up to 1890 kcal/day");
    expect(capped).toContain("That's a 880 kcal daily deficit.");
    expect(capped).toContain("You burn 2770 kcal/day");
  });
  it("CS-05b the minimum binding shows its ⚠ line", () => {
    const low = screen(
      html(
        <ProfileForm
          initial={{ sex: "female", ageYears: "30", heightCm: "160", startWeightKg: "55", activity: "light", goalWeightKg: "50", pace: "0.5" }}
          eligibleConfirmed
          context={today}
        />,
      ),
    );
    expect(low).toContain("Eat up to 1200 kcal/day");
    expect(low).toContain("⚠ Your limit stays at the safe minimum of 1200 kcal, so your pace is about 0.45 kg a week.");
  });
  it("before About you is complete: no numbers, no timeline", () => {
    const blank = screen(
      html(<ProfileForm initial={{ sex: "", ageYears: "", heightCm: "", startWeightKg: "", activity: "moderate", goalWeightKg: "", pace: "0.5" }} eligibleConfirmed context={today} />),
    );
    expect(blank).toContain("Fill in About you to see your numbers.");
    expect(blank).toContain("To lose – kg");
    expect(blank).toContain("Fill in your details to see your timeline.");
  });
  it("the eligibility tick shows only for someone who skipped it on Start; support and the medical line always", () => {
    expect(text).not.toContain("For adults 18+");
    expect(screen(html(<ProfileForm initial={prototype} eligibleConfirmed={false} context={today} />))).toContain("For adults 18+");
    const markup = html(<ProfileForm initial={prototype} eligibleConfirmed context={today} />);
    expect(markup).toContain('href="tel:+18666334220"');
    expect(markup).toContain('href="https://nedic.ca"');
    expect(screen(markup)).toContain("Calorie Snap gives estimates, not medical advice.");
  });
});

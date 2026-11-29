// T14: Progress with the prototype's example over the last 8 weeks: start 86.0, a check-in of 83.1 two weeks ago, then 14 logged
// days at a 715 kcal deficit → Now (est.) 81.8, Projected today 82.0, On plan, 38% of the way.
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { seedProfile, signIn, sidewaysOverflow, smallTargets, sql } from "./helpers";

test("Progress: too few days, then the prototype's numbers, the chart and its words", async ({ page, request }) => {
  const email = `progress-${randomUUID().slice(0, 8)}@example.test`;
  await signIn(page, request, email);
  await expect(page).toHaveURL(/\/start$/);
  await page.goto("/progress");
  await expect(page.getByText("Fill in your profile and your goal to see your progress.")).toBeVisible();

  await seedProfile(email); // start 86.0 eight weeks ago, a check-in of 83.1 two weeks ago, goal 75 at 0.5
  await page.reload();
  await expect(page.getByText("Log 3 days to see your weight trend. So far: 0 of 3.")).toBeVisible();

  await sql(
    `insert into meals (user_id, eaten_at, local_date, meal_type, name, kcal, source)
     select p.id, now() - make_interval(days => d), (now() at time zone p.timezone)::date - d, 'dinner', 'Dinner', 2055, 'quick_add'
     from profiles p join auth.users u on u.id = p.id, generate_series(1, 14) as d where u.email = $1`,
    [email],
  );
  await page.reload();
  const tiles = page.getByTestId("weight-tiles");
  await expect(tiles).toContainText(/Start\s*86\.0 kg/);
  await expect(tiles).toContainText(/Now \(est\.\)\s*81\.8 kg/);
  await expect(tiles).toContainText(/Goal\s*75\.0 kg/);
  const card = page.getByTestId("weight-card");
  await expect(card).toContainText("about −4.2 kg so far");
  await expect(card).toContainText(/Projected today\s*82\.0 kg/);
  await expect(card).toContainText(/You today\s*81\.8 kg/);
  await expect(card).toContainText(/Difference\s*On plan/);
  await expect(card).toContainText("38% of the way · about 6.8 kg to go");
  await expect(page.getByTestId("weight-chart")).toBeVisible();
  await expect(page.getByTestId("plan-line")).toHaveAttribute("stroke-dasharray", "6 5");
  // The words a screen reader gets instead of the picture.
  await expect(card.locator("figcaption")).toContainText(/^Weight chart from .+\. Plan: 86\.0 kg down to 75\.0 kg\. Your estimated weight today: 81\.8 kg\. Check-ins: .+ 83\.1 kg\. If you keep going: 75\.0 kg around .+\.$/);
  await expect(page.getByTestId("projection-card")).toContainText(/Stick to 2220 kcal a day and you reach 75\.0 kg around \w{3} \d{1,2}, \d{4}\. That is about 0\.50 kg a week\./);
  await expect(page.getByTestId("projection-card")).toContainText("So far you have averaged a 715 kcal daily deficit.");
  expect(await smallTargets(page)).toEqual([]);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);

  // T15: the check-in card (14 days since 83.1), Plan vs you, encouragement with ↻, BMI 25.8, the Weigh-ins list.
  await expect(page.getByTestId("check-in-card")).toContainText(/Last weigh-in was 2 weeks ago \(\w{3} \d{1,2}\)\. A quick check keeps the estimate honest\./);
  await expect(page.getByTestId("plan-vs-you")).toContainText("On plan · You are right where your plan says you should be.");
  const encouragement = page.getByTestId("encouragement");
  const firstLine = await encouragement.locator("p").textContent();
  await encouragement.getByRole("button", { name: "Show another" }).click();
  await expect(encouragement.locator("p")).not.toHaveText(firstLine!);
  await expect(page.getByRole("img", { name: "BMI 25.8, overweight range" })).toBeVisible();
  const weighIns = page.getByTestId("weigh-ins");
  await expect(weighIns.getByRole("heading")).toHaveText("Weigh-ins (2 entries)");
  await expect(weighIns.getByRole("listitem").first()).toContainText(/83\.1 kg\s*−2\.9 kg/);
  await expect(weighIns.getByRole("listitem").last()).toContainText(/86\.0 kg\s*Start/);

  // A check-in: out of range is refused; 82.0 is saved, then 81.9 the same day replaces it (CS-13).
  const weight = page.getByLabel("Today's weight");
  await weight.fill("400");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "That number looks outside the usual range." })).toBeVisible();
  await weight.fill("82.0");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved. Your numbers are updated." })).toBeVisible();
  await page.getByLabel("Today's weight").fill("81,9");
  await page.getByRole("button", { name: "Save" }).click();
  // The box clears once the server has it.
  await expect(page.getByLabel("Today's weight")).toHaveValue("");
  await page.reload();
  await expect(weighIns.getByRole("heading")).toHaveText("Weigh-ins (3 entries)");
  await expect(weighIns.getByRole("listitem").first()).toContainText(/81\.9 kg\s*−1\.2 kg/);
  await expect(tiles).toContainText(/Now \(est\.\)\s*81\.9 kg/);
  await expect(page.getByTestId("check-in-card")).toContainText("Last weigh-in was today");
  // CS-02: burn uses the latest check-in: 2770 at 83.1, 2750 at 81.9.
  await page.goto("/today");
  await expect(page.getByText("You burn about 2,750 kcal a day.", { exact: false })).toBeVisible();
});

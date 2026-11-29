// T16: the prototype's week (CS-10a): six full days with deficits 1050, 930, 1060, 490, 1345, 1120 against a 2770 burn.
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { seedProfile, signIn, sidewaysOverflow, smallTargets, sql } from "./helpers";

test("Calorie deficit and Calories this week", async ({ page, request }) => {
  const email = `week-${randomUUID().slice(0, 8)}@example.test`;
  await signIn(page, request, email);
  await expect(page).toHaveURL(/\/start$/);
  await seedProfile(email); // burn 2770, limit 2220
  const eaten = [1720, 1840, 1710, 2280, 1425, 1650]; // 6 days ago … yesterday
  for (const [i, kcal] of eaten.entries()) {
    await sql(
      `insert into meals (user_id, eaten_at, local_date, meal_type, name, kcal, source)
       select p.id, now() - make_interval(days => $2), (now() at time zone p.timezone)::date - $2, 'dinner', 'Dinner', $3, 'quick_add'
       from profiles p join auth.users u on u.id = p.id where u.email = $1`,
      [email, 6 - i, kcal],
    );
  }
  await page.goto("/progress");
  const deficit = page.getByTestId("deficit-card");
  await expect(deficit).toContainText("vs 2770 kcal maintenance");
  await expect(deficit).toContainText("Last 6 full days");
  await expect(deficit).toContainText("5,995 kcal total deficit");
  await expect(deficit).toContainText("Equals about 0.78 kg of fat lost (7,700 kcal ≈ 1 kg)");
  const chips = deficit.getByRole("listitem");
  await expect(chips).toHaveCount(7);
  await expect(chips.first()).toHaveAccessibleName(/: 1050 kcal deficit$/);
  await expect(chips.last()).toHaveAccessibleName("Today: about 550 kcal deficit if you eat to your limit");
  await expect(deficit).toContainText("Eating to your 2220 kcal limit every day is a 550 kcal daily deficit, about 0.50 kg a week.");

  const week = page.getByTestId("week-card");
  await expect(week).toContainText(`avg ${Math.round(eaten.reduce((a, b) => a + b) / 6)}/day`);
  // 2280 is over the 2220 limit: orange; the others green; today has nothing yet.
  await expect(week.locator("rect")).toHaveCount(7);
  const colours = await week.locator("rect").evaluateAll((rects) => rects.map((r) => r.getAttribute("data-colour")));
  expect(colours).toEqual(["under", "under", "under", "over", "under", "under", "none"]);
  await expect(week.getByRole("listitem").filter({ hasText: "2280 kcal" })).toHaveCount(1);
  expect(await smallTargets(page)).toEqual([]);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
});

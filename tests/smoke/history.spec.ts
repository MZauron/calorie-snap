// T17: Daily history (Under / Over / Too low / Not logged, the streak) and the day detail: the Too low box, the deficit and fat,
// macros "short", What you ate; a meal changed and removed there; another person's meals never shown; bad dates are 404s.
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { seedProfile, signIn, sidewaysOverflow, smallTargets, sql } from "./helpers";

async function meal(email: string, daysAgo: number, name: string, kcal: number, protein: number) {
  await sql(
    `insert into meals (user_id, eaten_at, local_date, meal_type, name, kcal, protein_g, source)
     select p.id, now() - make_interval(days => $2), (now() at time zone p.timezone)::date - $2, 'lunch', $3, $4, $5, 'search'
     from profiles p join auth.users u on u.id = p.id where u.email = $1`,
    [email, daysAgo, name, kcal, protein],
  );
}

test("Daily history, the day detail, a meal changed and removed there, and nobody else's day", async ({ page, request, browser }) => {
  const email = `history-${randomUUID().slice(0, 8)}@example.test`;
  await signIn(page, request, email);
  await expect(page).toHaveURL(/\/start$/);
  await seedProfile(email); // burn 2770, limit 2220, minimum 1500
  await meal(email, 0, "Yogurt", 1190, 60); // today: Under
  await meal(email, 1, "Pasta", 2000, 90); // yesterday: Under
  await meal(email, 2, "Soup", 1000, 70); // two days ago: 1425 in all → Too low
  await meal(email, 2, "Toast", 425, 35);
  await meal(email, 3, "Feast", 2300, 100); // Over
  // four days ago: nothing → Not logged

  await page.goto("/progress");
  const history = page.getByTestId("history");
  await expect(history).toContainText("2-day streak on target");
  const rows = history.getByRole("link");
  await expect(rows.nth(0)).toHaveAccessibleName(/: 1190 kcal, Under, 1580 kcal deficit$/);
  await expect(rows.nth(1)).toHaveAccessibleName(/: 2000 kcal, Under, 770 kcal deficit$/);
  await expect(rows.nth(2)).toHaveAccessibleName(/: 1425 kcal, Too low, 1345 kcal deficit$/);
  await expect(rows.nth(3)).toHaveAccessibleName(/: 2300 kcal, Over, 470 kcal deficit$/);
  await expect(rows.nth(4)).toHaveAccessibleName(/: not logged$/);
  await expect(history).toContainText("Tap a day to see what you ate.");

  // The Too low day.
  await rows.nth(2).click();
  await expect(page).toHaveURL(/\/progress\/day\/\d{4}-\d{2}-\d{2}$/);
  const dayUrl = page.url();
  await expect(page.getByTestId("day-summary")).toContainText("Eaten 1,425 / 2,220 kcal");
  await expect(page.getByTestId("too-low")).toHaveText("Below the safe minimum of 1500 kcal. Eating this little often can cost muscle, energy and mood.");
  await expect(page.getByTestId("day-deficit")).toContainText("1,345 kcal");
  await expect(page.getByTestId("day-deficit")).toContainText("That's about 175 g of fat burned (est.)");
  await expect(page.getByRole("progressbar", { name: "Protein" })).toHaveAttribute("aria-valuetext", "105 / 135 g · 30 g short");
  await expect(page.getByTestId("what-you-ate")).toContainText("What you ate · 2 items");
  expect(await smallTargets(page)).toEqual([]);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);

  // Q18: the toast changed to 2× (425 → 850): 1,850 in all, no longer Too low.
  await page.getByRole("button", { name: "Change Toast" }).click();
  const editor = page.getByTestId("meal-editor");
  await editor.getByRole("button", { name: "Increase portion" }).click();
  await editor.getByRole("button", { name: "Increase portion" }).click();
  await editor.getByRole("button", { name: "Increase portion" }).click();
  await editor.getByRole("button", { name: "Increase portion" }).click();
  await expect(editor.locator("output")).toHaveText("2×");
  await editor.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("day-summary")).toContainText("Eaten 1,850 / 2,220 kcal");
  await expect(page.getByTestId("too-low")).toHaveCount(0);
  // × and Undo.
  await page.getByRole("button", { name: "Remove Soup" }).click();
  await expect(page.getByTestId("day-summary")).toContainText("Eaten 850 / 2,220 kcal");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByTestId("day-summary")).toContainText("Eaten 1,850 / 2,220 kcal");

  // Bad dates are 404s.
  for (const bad of ["2099-01-01", "2026-02-30", "yesterday", "2000-01-01"]) {
    expect((await page.goto(`/progress/day/${bad}`))?.status(), bad).toBe(404);
  }

  // Another person opening the same day sees only their own (nothing), never these meals.
  const other = await browser.newContext({ viewport: { width: 375, height: 667 } });
  const otherPage = await other.newPage();
  const otherEmail = `history-other-${randomUUID().slice(0, 8)}@example.test`;
  await signIn(otherPage, other.request, otherEmail);
  await expect(otherPage).toHaveURL(/\/start$/);
  await seedProfile(otherEmail);
  await otherPage.goto(dayUrl);
  await expect(otherPage.getByTestId("what-you-ate")).toContainText("Nothing logged this day.");
  await expect(otherPage.getByText("Soup")).toHaveCount(0);
  await other.close();
});

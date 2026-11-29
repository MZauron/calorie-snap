// T18: Meal suggestions on Today: no food list, ideas from the foods you like, Suggest another, Log this, and too little left.
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { seedProfile, signIn, sidewaysOverflow, smallTargets, sql } from "./helpers";

test("Meal suggestions: no foods, then ideas from chicken & rice, another, Log this; then too little left", async ({ page, request }) => {
  const email = `ideas-${randomUUID().slice(0, 8)}@example.test`;
  await signIn(page, request, email);
  await expect(page).toHaveURL(/\/start$/);
  await seedProfile(email); // limit 2220, protein 135 g
  await page.goto("/today");
  const card = page.getByTestId("meal-ideas");
  await expect(card).toContainText("Add foods you like to get ideas");
  await expect(card.getByRole("link", { name: "Go to Foods" })).toHaveAttribute("href", "/foods");

  await sql(`insert into liked_foods (user_id, name) select id, n from auth.users, unnest(array['Chicken','Rice']) n where email = $1`, [email]);
  await page.reload();
  await expect(card).toContainText("From foods you like · each fits your 2220 kcal left");
  await card.getByRole("button", { name: "Suggest a meal" }).click();
  const idea = card.getByTestId("idea");
  await expect(idea).toContainText(/You like (chicken|rice)( & (chicken|rice))?/);
  await expect(idea).toContainText(/(Balanced|High protein|Light)/);
  await expect(idea).toContainText(/P \d+g · C \d+g · F \d+g/);
  const first = await idea.locator("h3").textContent();
  await idea.getByRole("button", { name: "Suggest another" }).click();
  await expect(idea.locator("h3")).not.toHaveText(first!);
  expect(await smallTargets(page)).toEqual([]);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);

  // Log this → the review card → Add to today: the idea is in the food log.
  const name = (await idea.locator("h3").textContent())!;
  await idea.getByRole("button", { name: "Log this" }).click();
  const review = page.getByTestId("review-card");
  await expect(review.getByRole("heading", { name })).toBeVisible();
  await review.getByRole("button", { name: "Add to today" }).click();
  await expect(page.getByRole("button", { name: `Remove ${name}` })).toBeVisible();

  // Under 150 kcal left: nothing big left today.
  await sql(
    `insert into meals (user_id, eaten_at, local_date, meal_type, name, kcal, source)
     select p.id, now(), (now() at time zone p.timezone)::date, 'dinner', 'Big dinner', 2100, 'quick_add' from profiles p join auth.users u on u.id = p.id where u.email = $1`,
    [email],
  );
  await page.reload();
  await expect(card).toContainText("Nothing big left today · a piece of fruit or tea fits");
});

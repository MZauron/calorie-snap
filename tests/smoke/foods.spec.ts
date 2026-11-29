// T19: the Foods tab: the same food list as Start (add, duplicate, empty, remove; list full is a unit test), and a food added
// here shows up in the next meal ideas.
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { seedProfile, signIn, sidewaysOverflow, smallTargets, sql } from "./helpers";

test("Foods: add, refuse a duplicate and an empty name, remove; a food added here feeds the meal ideas", async ({ page, request }) => {
  const email = `foods-${randomUUID().slice(0, 8)}@example.test`;
  await signIn(page, request, email);
  await expect(page).toHaveURL(/\/start$/);
  await seedProfile(email);
  await page.goto("/foods");
  await expect(page.getByRole("heading", { level: 1, name: "Foods" })).toBeVisible();
  await expect(page.getByText("Keep a list of the foods you enjoy.")).toBeVisible();
  const chips = page.getByRole("region", { name: "Or tap to add common foods" }).getByRole("button");
  await expect(chips).toHaveCount(20); // every common food not on the list
  await expect(page.getByText("My food list · 0 foods")).toBeVisible();
  expect(await smallTargets(page)).toEqual([]);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);

  const box = page.getByLabel("Add a food");
  await box.fill("  Salmon ");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Added: Salmon" })).toBeVisible();
  await expect(page.getByText("My food list · 1 food")).toBeVisible();
  await expect(chips).toHaveCount(19);
  await box.fill("SALMON");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "That food is already on your list." })).toBeVisible();
  await box.fill("");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Type a food to add it." })).toBeVisible();
  await page.getByRole("button", { name: "Add Eggs" }).click();
  await expect(page.getByRole("button", { name: "Remove Eggs" })).toBeVisible();
  await page.getByRole("button", { name: "Remove Eggs" }).click();
  await expect(page.getByRole("button", { name: "Remove Eggs" })).toHaveCount(0);
  await expect(page.getByText("My food list · 1 food")).toBeVisible();

  // The next meal ideas use it: salmon is the only food on the list.
  await page.getByRole("link", { name: "Today", exact: true }).click();
  await page.getByTestId("meal-ideas").getByRole("button", { name: "Suggest a meal" }).click();
  await expect(page.getByTestId("idea")).toContainText("You like salmon");
  await expect(page.getByTestId("idea").locator("h3")).toContainText(/[Ss]almon/);
  // The list is the user's own: nothing of anyone else's.
  expect((await sql<{ n: number }>(`select count(*)::int as n from liked_foods f join auth.users u on u.id = f.user_id where u.email = $1`, [email]))[0]!.n).toBe(1);
});

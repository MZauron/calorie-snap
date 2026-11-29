// T10: from Today to Scan, Add it manually: search and pick a food, change the portion and the meal, Add to today; quick add;
// then the same meal again from "Or log a recent meal". Each one shows on Today.
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { seedProfile, signIn, sidewaysOverflow, smallTargets } from "./helpers";

test("log by search, by quick add and again from a recent meal; each shows on Today", async ({ page, request }) => {
  const email = `manual-${randomUUID().slice(0, 8)}@example.test`;
  await signIn(page, request, email);
  await expect(page).toHaveURL(/\/start$/);
  await seedProfile(email);
  await page.goto("/today");
  await expect(page.getByRole("img", { name: "2220 kcal left" })).toBeVisible();

  // Today → + Add food → Scan → Add it manually.
  await page.getByRole("link", { name: "Add food" }).click();
  await expect(page).toHaveURL(/\/scan$/);
  await expect(page.getByText("2220 kcal left")).toBeVisible();
  await page.getByRole("link", { name: "Forgot a photo? Add it manually" }).click();
  await expect(page).toHaveURL(/\/scan\/manual$/);
  await expect(page.getByRole("heading", { name: "Popular foods" })).toBeVisible();
  expect(await smallTargets(page)).toEqual([]);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);

  // Search, prefix first: "app" → Apple juice, Apple pie… then An apple.
  await page.getByLabel("Search for a food or meal").fill("app");
  const results = page.getByRole("list", { name: "Results" }).getByRole("button");
  await expect(results.first()).toHaveAccessibleName(/^Apple/);
  await page.getByRole("button", { name: "An apple, 95 kcal" }).click();

  // The review card: 1.25 × an apple is 119 kcal; Snack; "After this you'll have 2101 kcal left."
  const card = page.getByTestId("review-card");
  await expect(card.getByTestId("review-kcal")).toContainText("95");
  await card.getByRole("button", { name: "Increase portion" }).click();
  await expect(card.getByTestId("review-kcal")).toContainText("119");
  await card.getByText("Snack", { exact: true }).click();
  await expect(card).toContainText("After this you'll have 2101 kcal left.");
  expect(await smallTargets(page)).toEqual([]);
  await card.getByRole("button", { name: "Add to today" }).click();

  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByRole("img", { name: "2101 kcal left" })).toBeVisible();
  await expect(page.getByText(/^Snack · \d{1,2}:\d\d [AP]M · P 1g · C 31g · F 0g$/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove An apple" })).toBeVisible();
  await expect(page.getByTestId("ring-card")).toContainText(/Eaten\s*119 kcal/);

  // Quick add: 0 kcal is refused; "Mom's soup", 350 kcal goes through the review card.
  await page.goto("/scan/manual");
  await page.getByLabel("Food", { exact: true }).fill("Mom's soup");
  await page.getByLabel("kcal", { exact: true }).fill("0");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Something in this meal needs a look." })).toBeVisible();
  await page.getByLabel("kcal", { exact: true }).fill("350");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByTestId("review-kcal")).toContainText("350");
  await page.getByRole("button", { name: "Add to today" }).click();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByRole("img", { name: "1751 kcal left" })).toBeVisible();

  // Or log a recent meal: newest first; + adds it again at once.
  await page.goto("/scan");
  const recent = page.getByRole("region", { name: "Or log a recent meal" });
  await expect(recent.getByRole("button")).toHaveCount(2);
  await expect(recent.getByRole("button").first()).toHaveAccessibleName("Add Mom's soup again");
  await recent.getByRole("button", { name: "Add Mom's soup again" }).click();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByRole("img", { name: "1401 kcal left" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove Mom's soup" })).toHaveCount(2);
});

// T07: the food list on Start, by typing and by tapping, at 375 px with 44 px targets.
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { signIn, sidewaysOverflow, smallTargets } from "./helpers";

test("Start: add by typing and by tapping, refuse a duplicate, remove, then save the list", async ({ page, request }) => {
  await signIn(page, request, `start-${randomUUID().slice(0, 8)}@example.test`);
  await expect(page).toHaveURL(/\/start$/);
  await expect(page.getByRole("heading", { level: 1, name: "What do you like to eat?" })).toBeVisible();
  await expect(page.getByText("My food list · 0 foods")).toBeVisible();
  await expect(page.getByText("Nothing yet.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
  const quick = page.getByRole("region", { name: "Or tap to add" }).getByRole("button");
  await expect(quick).toHaveCount(16);
  await expect(quick.first()).toHaveAccessibleName("Add Chicken");
  expect(await smallTargets(page)).toEqual([]);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);

  // Typed, trimmed; the box clears and says what was added.
  const box = page.getByLabel("Add a food");
  await box.fill("  Greek   yogurt ");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Added: Greek yogurt" })).toBeVisible();
  await expect(box).toHaveValue("");
  await expect(page.getByText("My food list · 1 food")).toBeVisible();
  // Greek yogurt is a quick chip too: it disappears from the chips, and the 17th suggestion (Cheese) takes a place.
  await expect(quick.filter({ hasText: "Greek yogurt" })).toHaveCount(0);
  await expect(quick.last()).toHaveAccessibleName("Add Cheese");

  // Tapped.
  await page.getByRole("button", { name: "Add Chicken" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Added: Chicken" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove Chicken" })).toBeVisible();
  await expect(page.getByText("My food list · 2 foods")).toBeVisible();

  // A duplicate in another case, and an empty name.
  await box.fill("chicken");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "That food is already on your list." })).toBeVisible();
  await expect(box).toHaveValue("chicken");
  await box.fill("   ");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Type a food to add it." })).toBeVisible();

  // ×: removed, and back among the chips.
  await page.getByRole("button", { name: "Remove Chicken" }).click();
  await expect(page.getByRole("button", { name: "Remove Chicken" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Add Chicken" })).toBeVisible();
  await expect(page.getByText("My food list · 1 food")).toBeVisible();

  // The list stays after a reload; Save my list needs the eligibility tick, then goes to Profile.
  await page.reload();
  await expect(page.getByRole("button", { name: "Remove Greek yogurt" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Just looking? See a simulated example" })).toHaveAttribute("href", "/demo");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Save my list" }).click();
  await expect(page).toHaveURL(/\/profile$/);
});

test("/demo is a placeholder that needs no account", async ({ page }) => {
  await page.goto("/demo");
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByText("The simulated example is coming soon.")).toBeVisible();
});

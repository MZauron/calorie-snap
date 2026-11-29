// T11: a photo in (the fake estimate picks its reply by the photo's size), the estimate card's corrections, Add to today.
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { png } from "../support/png";
import { seedProfile, signIn, sidewaysOverflow, smallTargets } from "./helpers";

/** 40×40 → the pizza, 41×40 → a bowl, 42×40 → a low-confidence salad, 43×40 → no food (src/lib/integrations/vision/fake.ts). */
const upload = (page: Page, width: number) =>
  page.getByTestId("upload-input").setInputFiles({ name: "plate.png", mimeType: "image/png", buffer: Buffer.from(png(width, 40)) });

test("Scan: no food, low confidence, then the pizza corrected item by item and added to Today", async ({ page, request }) => {
  const email = `scan-${randomUUID().slice(0, 8)}@example.test`;
  await signIn(page, request, email);
  await expect(page).toHaveURL(/\/start$/);
  await seedProfile(email);
  await page.goto("/scan");
  await expect(page.getByText("Fit the whole plate in the frame, shot from above.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Take a photo" })).toBeVisible();
  expect(await smallTargets(page)).toEqual([]);

  await upload(page, 43);
  await expect(page.getByRole("alert").filter({ hasText: "We couldn't see food in this photo." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Add it manually" })).toHaveAttribute("href", "/scan/manual");
  await page.getByRole("button", { name: "Retake" }).click();

  await upload(page, 42);
  const card = page.getByTestId("estimate-card");
  await expect(card).toContainText("Not sure about this one · check the items");
  await card.getByRole("button", { name: "Retake" }).click();

  await upload(page, 40);
  await expect(card).toContainText("Estimated from photo · 87% confident");
  await expect(card.getByRole("heading", { name: "Margherita pizza, 2 slices" })).toBeVisible();
  const kcal = card.getByTestId("estimate-kcal");
  await expect(kcal).toContainText("520");
  expect(await smallTargets(page)).toEqual([]);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);

  // CS-15a: Cooked in oil → 640, with the update and the saved note.
  await card.getByRole("button", { name: "Cooked in oil" }).click();
  await expect(kcal).toContainText("640");
  await expect(card).toContainText("Updated: added cooking oil (+120 kcal)");
  await expect(card).toContainText('Saved with this meal: "Cooked in oil"');
  await expect(card.getByRole("button", { name: "Cooked in oil" })).toBeDisabled();
  // Swap (+80), × the drizzle (−40), + Side of bread (+110).
  await card.getByRole("button", { name: "Swap: Regular-crust pizza" }).click();
  await expect(kcal).toContainText("720");
  await card.getByRole("button", { name: "Remove Oil drizzle" }).click();
  await expect(kcal).toContainText("680");
  await card.getByRole("button", { name: "Add Side of bread" }).click();
  await expect(kcal).toContainText("790");
  // A typed "+50 kcal" is applied by the rules; "Didn't finish" scales the meal ×0.75 (790 × 0.75 + 50 = 643).
  await card.getByLabel("Your note").fill("+50 kcal");
  await card.getByRole("button", { name: "Apply note" }).click();
  await expect(kcal).toContainText("840");
  await card.getByRole("button", { name: "Didn't finish" }).click();
  await expect(kcal).toContainText("643");
  // Portion 1.25×: 790 × 0.75 × 1.25 + 50 = 791.
  await card.getByRole("button", { name: "Increase portion" }).click();
  await expect(kcal).toContainText("791");
  // Anything else goes to the model (the fake makes every item 10% smaller): (504 + 108 + 99) × 0.9375 + 50 = 717.
  await card.getByLabel("Your note").fill("no crust");
  await card.getByRole("button", { name: "Apply note" }).click();
  await expect(card).toContainText("Updated from your note");
  await expect(kcal).toContainText("717");

  await card.getByText("Dinner", { exact: true }).click();
  await card.getByRole("button", { name: "Add to today" }).click();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByRole("button", { name: "Remove Margherita pizza, 2 slices" })).toBeVisible();
  await expect(page.getByText(/^Dinner · /)).toBeVisible();
  await expect(page.getByRole("img", { name: `${2220 - 717} kcal left` })).toBeVisible();
});

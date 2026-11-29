// T08: Profile's numbers update as the person types, each change is saved, and a refused value says why.
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { signIn, sidewaysOverflow, smallTargets } from "./helpers";

test("Profile: fill in, see the numbers, saved on change, kept after a reload; a goal below a healthy weight is refused", async ({ page, request }) => {
  await signIn(page, request, `profile-${randomUUID().slice(0, 8)}@example.test`);
  await expect(page).toHaveURL(/\/start$/);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/profile$/);

  const numbers = page.getByTestId("daily-numbers");
  const saved = page.getByRole("status").filter({ hasText: "Saved" });
  await expect(numbers).toContainText("Fill in About you to see your numbers.");
  await expect(page.getByTestId("timeline")).toHaveText("Fill in your details to see your timeline.");

  await page.getByText("Male", { exact: true }).click();
  await expect(saved).toBeVisible();
  await page.getByLabel("Age").fill("42");
  await page.getByLabel("Height").fill("178");
  await page.getByLabel("Start weight").fill("92");
  // Worked out as the person types, before anything else is saved.
  await expect(numbers).toContainText(/You burn\s*2830 kcal\/day/);
  await expect(numbers).toContainText(/Eat up to\s*2280 kcal\/day/);
  await expect(numbers).toContainText(/Protein\s*145 g\/day/);
  await expect(numbers).toContainText("That's a 550 kcal daily deficit.");
  await page.getByLabel("Goal weight").fill("82");
  await page.getByLabel("Goal weight").blur();
  await expect(saved).toBeVisible();
  await expect(page.getByTestId("timeline")).toContainText("Lose 10.0 kg in about 20 weeks, by");
  expect(await smallTargets(page)).toEqual([]);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);

  // Pace 1 kg at 92 kg is capped at 0.9.
  await page.getByText("1 kg", { exact: false }).click();
  await expect(page.getByText("* Capped at 0.9 kg for you")).toBeVisible();
  await expect(numbers).toContainText("Pace limited to 0.9 kg a week");
  await expect(saved).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Age")).toHaveValue("42");
  await expect(page.getByLabel("Goal weight")).toHaveValue("82");
  await expect(page.getByRole("radio", { name: "1 kg*" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Male", exact: true })).toBeChecked();

  // A goal below a healthy BMI for 178 cm is refused and nothing changes.
  await page.getByLabel("Goal weight").fill("55");
  await page.getByLabel("Goal weight").blur();
  await expect(page.getByRole("alert").filter({ hasText: "That goal is below a healthy weight for your height." })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Goal weight")).toHaveValue("82");
});

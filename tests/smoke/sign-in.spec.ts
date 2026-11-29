// The T05 loop against the local Supabase: the code is read from its mail catcher (nothing is really sent).
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("a new person signs in to Start and confirms eligibility; a returning one lands on Today", async ({ page, request }) => {
  const email = `smoke-${randomUUID().slice(0, 8)}@example.test`;
  await signIn(page, request, email);
  await expect(page).toHaveURL(/\/start$/);

  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "18 or older" })).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/profile$/);

  // Signed out (cookies gone), then back: the code limit allows one email per minute per address.
  await page.context().clearCookies();
  await page.goto("/today");
  await expect(page).toHaveURL(/\/sign-in$/);
  test.slow();
  await page.waitForTimeout(61_000);
  await signIn(page, request, email);
  await expect(page).toHaveURL(/\/today$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/today$/);
});

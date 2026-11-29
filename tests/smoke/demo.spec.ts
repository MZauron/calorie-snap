// T20 (CS-21): the simulated example: /demo with no account; signed in, Load simulated example (read-only, apart from real
// data), then Start fresh, which deletes only the example's rows.
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { seedProfile, signIn, sidewaysOverflow, smallTargets, sql } from "./helpers";

test("/demo: every screen of the example, no account", async ({ page }) => {
  // Q22: reachable from the sign-in page.
  await page.goto("/sign-in");
  await page.getByRole("link", { name: "Just looking? See a simulated example" }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByTestId("demo-banner")).toContainText("Simulated example with sample data");
  await expect(page.getByRole("link", { name: "Sign in to start" })).toHaveAttribute("href", "/sign-in");
  await expect(page.getByRole("img", { name: "1030 kcal left" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Remove / })).toHaveCount(0);
  expect(await smallTargets(page)).toEqual([]);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);

  const bar = page.getByRole("navigation", { name: "Main" });
  await bar.getByRole("link", { name: "Progress" }).click();
  await expect(page).toHaveURL(/\/demo\/progress$/);
  await expect(page.getByTestId("weight-tiles")).toContainText(/Now \(est\.\)\s*81\.8 kg/);
  await expect(page.getByTestId("weight-card")).toContainText("38% of the way");
  await expect(page.getByTestId("deficit-card")).toContainText("5,995 kcal total deficit");
  await expect(page.getByTestId("check-in-card")).not.toContainText("Today's weight");
  await page.getByTestId("history").getByRole("link").nth(2).click();
  await expect(page).toHaveURL(/\/demo\/progress\/day\//);
  await expect(page.getByTestId("too-low")).toBeVisible();
  await bar.getByRole("link", { name: "Foods" }).click();
  await expect(page.getByText("My food list · 6 foods")).toBeVisible();
  await bar.getByRole("link", { name: "Profile" }).click();
  await expect(page.getByTestId("daily-numbers")).toContainText(/You burn\s*2770 kcal\/day/);
  await expect(page.getByLabel("Age")).toBeDisabled();
});

test("signed in: Load simulated example, read-only and apart from real data; Start fresh keeps every real row", async ({ page, request }) => {
  const email = `demo-${randomUUID().slice(0, 8)}@example.test`;
  await signIn(page, request, email);
  await expect(page).toHaveURL(/\/start$/);
  await seedProfile(email);
  await sql(
    `insert into meals (user_id, eaten_at, local_date, meal_type, name, kcal, source)
     select p.id, now(), (now() at time zone p.timezone)::date, 'lunch', 'My real lunch', 500, 'quick_add' from profiles p join auth.users u on u.id = p.id where u.email = $1`,
    [email],
  );
  await page.goto("/profile");
  const example = page.getByTestId("example-card");
  await expect(example).toContainText("You are starting from scratch.");
  await expect(example.getByRole("button", { name: "Start fresh" })).toBeDisabled();
  await example.getByRole("button", { name: "Load simulated example" }).click();

  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByTestId("demo-banner")).toContainText("Simulated example with sample data");
  await expect(page.getByRole("img", { name: "1030 kcal left" })).toBeVisible();
  await expect(page.getByText("My real lunch")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Remove / })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Add food" })).toHaveCount(0);
  await page.goto("/scan");
  await expect(page).toHaveURL(/\/today$/);
  await page.goto("/progress");
  await expect(page.getByTestId("demo-banner")).toBeVisible();
  await expect(page.getByTestId("weight-tiles")).toContainText(/Now \(est\.\)\s*81\.8 kg/);
  await page.goto("/profile");
  await expect(page.getByTestId("example-card")).toContainText("You are viewing a simulated example");
  await expect(page.getByLabel("Age")).toBeDisabled();

  const rows = async (demo: boolean) =>
    (await sql<{ n: number }>(`select count(*)::int as n from meals m join auth.users u on u.id = m.user_id where u.email = $1 and m.is_demo = $2`, [email, demo]))[0]!.n;
  expect(await rows(true)).toBeGreaterThan(100);
  expect(await rows(false)).toBe(1);

  // Start fresh from the banner: the example's rows go, the real lunch stays.
  await page.getByTestId("demo-banner").getByRole("button", { name: "Start fresh" }).click();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByTestId("demo-banner")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Remove My real lunch" })).toBeVisible();
  await expect(page.getByRole("img", { name: "1720 kcal left" })).toBeVisible();
  expect([await rows(true), await rows(false)]).toEqual([0, 1]);
});

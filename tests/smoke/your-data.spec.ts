// T22: the privacy page, Download my data, and Delete my account with a real sign-in (its sessions included).
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { seedProfile, sidewaysOverflow, signIn, smallTargets, sql } from "./helpers";

async function download(page: Page) {
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download my data" }).click()]);
  return { name: file.suggestedFilename(), data: JSON.parse(await readFile(await file.path(), "utf8")) };
}

test("the privacy page can be read before signing in", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { name: "Photos and AI" })).toBeVisible();
  expect(await smallTargets(page)).toEqual([]);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
  await page.getByRole("link", { name: "Back to sign in" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  // Signed out, there is nothing to download.
  await page.goto("/api/my-data");
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("download, also during the example; keep the account, then delete it everywhere", async ({ page, request, browser }) => {
  const email = `data-${randomUUID().slice(0, 8)}@example.test`;
  await signIn(page, request, email);
  await expect(page).toHaveURL(/\/start$/);
  await seedProfile(email);
  const [user] = await sql<{ id: string }>("select id from auth.users where email = $1", [email]);
  await sql(
    "insert into meals (user_id, eaten_at, local_date, meal_type, name, kcal, source, note) values ($1, now(), current_date, 'lunch', 'My own lunch', 500, 'quick_add', 'Cooked in oil')",
    [user!.id],
  );

  await page.goto("/profile");
  const first = await download(page);
  expect(first.name).toMatch(/^calorie-snap-my-data-\d{4}-\d\d-\d\d\.json$/);
  expect(first.data.meals).toMatchObject([{ name: "My own lunch", note: "Cooked in oil" }]);
  expect(JSON.stringify(first.data)).not.toContain(email);
  expect(await smallTargets(page)).toEqual([]);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);

  // While the example is showing: still only the person's own data.
  await page.getByRole("button", { name: "Load simulated example" }).click();
  await expect(page).toHaveURL(/\/today$/);
  await page.goto("/profile");
  await expect(page.getByText("The example isn't in the download.")).toBeVisible();
  expect((await download(page)).data.meals).toHaveLength(1);

  // The 6th download within 10 minutes says to wait.
  for (let i = 3; i <= 5; i++) await download(page);
  await page.getByRole("link", { name: "Download my data" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Please try again in 10 minutes." })).toBeVisible();

  // Asking first: Keep my account has the focus, and it and Escape change nothing.
  const dialog = page.getByRole("dialog", { name: "Delete your account?" });
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(dialog.getByRole("button", { name: "Keep my account" })).toBeFocused();
  expect(await smallTargets(page)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "Delete my account" }).click();
  await dialog.getByRole("button", { name: "Keep my account" }).click();
  await expect(dialog).toBeHidden();
  expect(await sql("select id from auth.users where id = $1", [user!.id])).toHaveLength(1);

  // A second device with the same session, and an idea remembered in this browser.
  const other = await browser.newContext({ storageState: await page.context().storageState() });
  const otherPage = await other.newPage();
  await otherPage.goto("/today");
  await expect(otherPage).toHaveURL(/\/today$/);
  await page.evaluate(() => {
    localStorage.setItem("calorie-snap:ideas:2026-11-24", "[]");
    localStorage.setItem("calorie-snap:install-hint", "hidden");
  });

  await page.getByRole("button", { name: "Delete my account" }).click();
  await dialog.getByRole("button", { name: "Delete for good" }).click();
  await expect(page).toHaveURL(/\/sign-in\?deleted=1$/);
  await expect(page.getByText("Your account and what you logged are deleted.")).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("calorie-snap:")))).toEqual([]);
  for (const [table, column] of [["auth.users", "id"], ["auth.sessions", "user_id"], ["auth.identities", "user_id"], ["profiles", "id"], ["meals", "user_id"], ["weigh_ins", "user_id"]])
    expect(await sql(`select 1 from ${table} where ${column} = $1`, [user!.id]), table).toEqual([]);

  await page.goto("/today");
  await expect(page).toHaveURL(/\/sign-in$/);
  await otherPage.goto("/today");
  await expect(otherPage).toHaveURL(/\/sign-in$/);
  await other.close();
});

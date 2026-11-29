// The T05 loop against the local Supabase: the code is read from its mail catcher (nothing is really sent).
import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

const MAIL = "http://127.0.0.1:54624";

async function latestCode(request: APIRequestContext, email: string): Promise<string> {
  let code = "";
  await expect
    .poll(async () => {
      const search = await (await request.get(`${MAIL}/api/v1/search`, { params: { query: `to:${email}` } })).json();
      const id = search.messages?.[0]?.ID;
      if (!id) return false;
      const message = await (await request.get(`${MAIL}/api/v1/message/${id}`)).json();
      code = /\b\d{6}\b/.exec(message.Text)?.[0] ?? "";
      return code !== "";
    })
    .toBe(true);
  return code;
}

async function signIn(page: Page, request: APIRequestContext, email: string) {
  await page.goto("/");
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await page.getByLabel("6-digit code").fill(await latestCode(request, email));
  await page.getByRole("button", { name: "Sign in" }).click();
}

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

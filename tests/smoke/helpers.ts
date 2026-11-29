// Shared by the smoke tests: sign in against the local Supabase, reading the code from its mail catcher (nothing is really sent).
import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { Client } from "pg";

const MAIL = "http://127.0.0.1:54624";

export async function latestCode(request: APIRequestContext, email: string): Promise<string> {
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

export async function signIn(page: Page, request: APIRequestContext, email: string) {
  await page.goto("/");
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await page.getByLabel("6-digit code").fill(await latestCode(request, email));
  await page.getByRole("button", { name: "Sign in" }).click();
}

/** Every visible link, button and form control smaller than 44 × 44 px (the label of a radio counts for it). */
export async function smallTargets(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const small: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>("a, button, input, select, textarea, [role=button]")) {
      const target = el instanceof HTMLInputElement && (el.type === "radio" || el.type === "checkbox") && el.closest("label") ? el.closest("label")! : el;
      const box = target.getBoundingClientRect();
      const style = getComputedStyle(el);
      if ((el as HTMLInputElement).type === "hidden" || style.display === "none" || style.visibility === "hidden" || box.width === 0) continue;
      if (el.classList.contains("sr-only") && target === el) continue;
      if (box.width < 44 || box.height < 44) small.push(`${el.tagName} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim()}" ${Math.round(box.width)}×${Math.round(box.height)}`);
    }
    return small;
  });
}

export const sidewaysOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

/** A query on the LOCAL database (scripts/test-smoke.sh checks the address), for seeding what the app can't create yet. */
export async function sql<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const url = process.env.CS_DB_URL;
  if (!url || !/@(127\.0\.0\.1|localhost):/.test(url)) throw new Error("CS_DB_URL must be the local database: run npm run test:smoke");
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    return (await client.query(text, params)).rows as T[];
  } finally {
    await client.end();
  }
}

/** The prototype's example person (CS-02b): burn 2770, limit 2220, protein 135 g. */
export async function seedProfile(email: string) {
  await sql(
    `update profiles set eligible_confirmed_at = now(), sex = 'male', age_years = 32, age_recorded_on = (now() at time zone timezone)::date,
       height_cm = 178, start_weight_kg = 86, start_date = (now() at time zone timezone)::date - 56, goal_weight_kg = 75, pace_kg_week = 0.5
     where id = (select id from auth.users where email = $1)`,
    [email],
  );
  await sql(
    `insert into weigh_ins (user_id, measured_on, weight_kg)
     select p.id, (now() at time zone p.timezone)::date - 14, 83.1 from profiles p join auth.users u on u.id = p.id where u.email = $1`,
    [email],
  );
}


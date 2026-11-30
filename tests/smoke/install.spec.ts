// T21: what a phone needs to install the app, the offline page, and the Home Screen tip from the third logged day.
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { seedProfile, signIn, sidewaysOverflow, smallTargets, sql } from "./helpers";

/** One meal, `daysAgo` days before today in the person's zone. */
const seedMeal = (email: string, daysAgo: number) =>
  sql(
    `insert into meals (user_id, eaten_at, local_date, meal_type, name, kcal, source)
     select p.id, now() - make_interval(days => $2), (now() at time zone p.timezone)::date - $2::int, 'lunch', 'Soup', 500, 'search'
     from profiles p join auth.users u on u.id = p.id where u.email = $1`,
    [email, daysAgo],
  );

test("The manifest, its icons and the iPhone icon are there without signing in", async ({ page, request }) => {
  await page.goto("/sign-in");
  const manifest = await (await request.get((await page.locator('link[rel="manifest"]').getAttribute("href"))!)).json();
  expect(manifest.display).toBe("standalone");
  const apple = (await page.locator('link[rel="apple-touch-icon"]').getAttribute("href"))!;
  for (const src of [apple, ...manifest.icons.map((i: { src: string }) => i.src)]) {
    const response = await request.get(src);
    expect(response.status(), src).toBe(200);
    expect(response.headers()["content-type"], src).toBe("image/png");
  }
  const worker = await request.get("/sw.js");
  expect(worker.headers()["content-type"]).toContain("javascript");
  expect(worker.headers()["cache-control"]).toBe("no-cache");
});

test("Only the offline page is kept in the browser", async ({ page, request }) => {
  await signIn(page, request, `install-${randomUUID().slice(0, 8)}@example.test`);
  await expect(page).toHaveURL(/\/start$/);
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  for (const path of ["/today", "/progress", "/profile"]) await page.goto(path);
  const kept = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const name of await caches.keys()) for (const r of await (await caches.open(name)).keys()) urls.push(new URL(r.url).pathname);
    return urls;
  });
  expect(kept).toEqual(["/offline.html"]);

  await page.goto("/offline.html");
  await expect(page.getByRole("heading", { name: "We can't reach Calorie Snap" })).toBeVisible();
  expect(await smallTargets(page)).toEqual([]);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
});

test("The Home Screen tip shows from the third logged day, until it's hidden", async ({ page, request }) => {
  const email = `install-${randomUUID().slice(0, 8)}@example.test`;
  await signIn(page, request, email);
  await expect(page).toHaveURL(/\/start$/);
  await seedProfile(email);
  const tip = page.getByTestId("install-hint");

  // Two meals on one day and one on another: two logged days.
  for (const daysAgo of [5, 5, 1]) await seedMeal(email, daysAgo);
  await page.goto("/today");
  await expect(page.getByTestId("ring-card")).toBeVisible();
  await expect(tip).toHaveCount(0);

  await seedMeal(email, 0);
  await page.reload();
  await expect(tip).toContainText("Tap Share");
  expect(await smallTargets(page)).toEqual([]);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);

  await tip.getByRole("button", { name: "Hide this tip" }).click();
  await expect(tip).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("ring-card")).toBeVisible();
  await expect(tip).toHaveCount(0);
});

// T09: Today empty, with fake meals under the limit (the prototype's CS-08a numbers) and over it; × and Undo change every number.
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { signIn, sidewaysOverflow, smallTargets, sql } from "./helpers";

/** The prototype's example person (CS-02b): burn 2770, limit 2220, protein 135 g. */
async function seedProfile(email: string) {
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

/** A meal today in the person's zone, at `minutesAgo` before now. */
async function seedMeal(email: string, meal: { name: string; type: string; kcal: number; p: number; c: number; f: number; minutesAgo: number }) {
  await sql(
    `insert into meals (user_id, eaten_at, local_date, meal_type, name, kcal, protein_g, carbs_g, fat_g, source)
     select p.id, now() - make_interval(mins => $7), ((now() - make_interval(mins => $7)) at time zone p.timezone)::date, $2, $3, $4, $5, $6, $8, 'search'
     from profiles p join auth.users u on u.id = p.id where u.email = $1`,
    [email, meal.type, meal.name, meal.kcal, meal.p, meal.c, meal.minutesAgo, meal.f],
  );
}

test("Today: empty, then the prototype's day (1030 kcal left), × and Undo, then over the limit", async ({ page, request }) => {
  const email = `today-${randomUUID().slice(0, 8)}@example.test`;
  await signIn(page, request, email);
  await expect(page).toHaveURL(/\/start$/);
  await page.goto("/today");
  await expect(page.getByText("Fill in your profile to see what's left today.")).toBeVisible();

  await seedProfile(email);
  await page.reload();
  const ring = page.getByTestId("ring-card");
  await expect(page.getByRole("img", { name: "2220 kcal left" })).toBeVisible();
  await expect(page.getByText("Nothing logged yet today. Snap your first meal.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Snap your food" }).first()).toHaveAttribute("href", "/scan");
  await expect(page.getByText("You burn about 2,770 kcal a day.", { exact: false })).toBeVisible();

  // CS-08a: three meals for 1190 kcal and 71 g protein (minutes ago, so they're today and in order).
  await seedMeal(email, { name: "Greek yogurt & berries", type: "breakfast", kcal: 280, p: 22, c: 34, f: 6, minutesAgo: 3 });
  await seedMeal(email, { name: "Chicken burrito bowl", type: "lunch", kcal: 620, p: 42, c: 68, f: 18, minutesAgo: 2 });
  await seedMeal(email, { name: "Apple & peanut butter", type: "snack", kcal: 290, p: 7, c: 30, f: 16, minutesAgo: 1 });
  await page.reload();
  await expect(page.getByRole("img", { name: "1030 kcal left" })).toBeVisible();
  await expect(ring).toContainText(/Daily limit\s*2220 kcal/);
  await expect(ring).toContainText(/Eaten\s*1190 kcal/);
  await expect(ring).toContainText(/Deficit so far\s*1,580 kcal/);
  await expect(ring).toContainText("Ends near 550 if you eat to your limit");
  await expect(page.getByRole("progressbar", { name: "Protein" })).toHaveAttribute("aria-valuetext", "71 / 135 g · 64 g to go");
  await expect(page.getByText("You still need 64 g protein in 1030 kcal.", { exact: false })).toBeVisible();
  await expect(page.getByText("From foods you like · each fits your 1030 kcal left")).toBeVisible();
  await expect(page.getByText(/Lunch · \d{1,2}:\d\d [AP]M · P 42g · C 68g · F 18g/)).toBeVisible();
  expect(await smallTargets(page)).toEqual([]);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);

  // × on the 620 kcal lunch: every number moves; Undo puts it back.
  await page.getByRole("button", { name: "Remove Chicken burrito bowl" }).click();
  await expect(page.getByRole("img", { name: "1650 kcal left" })).toBeVisible();
  await expect(ring).toContainText(/Eaten\s*570 kcal/);
  await expect(ring).toContainText(/Deficit so far\s*2,200 kcal/);
  await expect(page.getByRole("progressbar", { name: "Protein" })).toHaveAttribute("aria-valuetext", "29 / 135 g · 106 g to go");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("img", { name: "1030 kcal left" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove Chicken burrito bowl" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("img", { name: "1030 kcal left" })).toBeVisible();

  // A removal without Undo stays removed.
  await page.getByRole("button", { name: "Remove Apple & peanut butter" }).click();
  await expect(page.getByRole("img", { name: "1320 kcal left" })).toBeVisible();
  // "Meal removed" shows once the server has it.
  await expect(page.getByRole("status").filter({ hasText: "Meal removed" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("img", { name: "1320 kcal left" })).toBeVisible();

  // Over the limit: the ring is full and amber, "N kcal over", no tip, never red.
  await seedMeal(email, { name: "Lasagna", type: "dinner", kcal: 1500, p: 30, c: 150, f: 60, minutesAgo: 0 });
  await page.reload();
  await expect(page.getByRole("img", { name: "180 kcal over" })).toBeVisible();
  await expect(page.getByTestId("ring-progress")).toHaveAttribute("data-over", "true");
  await expect(page.getByText("You still need", { exact: false })).toHaveCount(0);
});

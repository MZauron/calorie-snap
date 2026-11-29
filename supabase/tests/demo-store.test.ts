// CS-21: the simulated example is held apart from real data, and Start fresh deletes only demo rows.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { clearDemo, loadDemo } from "@/lib/db/demo";
import { insertMeal } from "@/lib/db/meals";
import { getProfile } from "@/lib/db/profiles";
import { upsertCheckIn } from "@/lib/db/weigh-ins";
import { demoExample } from "@/lib/demo/example";
import { apiEnabled, closeDb, q } from "./helpers";

describe.skipIf(!apiEnabled)("the simulated example in the database", () => {
  const alex = randomUUID();
  const bea = randomUUID();
  const count = async (user: string, table: string, demo: boolean) => (await q<{ n: number }>(`select count(*)::int as n from ${table} where user_id = $1 and is_demo = $2`, [user, demo]))[0]!.n;

  beforeAll(async () => {
    for (const id of [alex, bea]) {
      await q("insert into auth.users (id, email) values ($1, $2)", [id, `${id}@example.test`]);
      await q("insert into profiles (id) values ($1)", [id]);
      // Each has one real meal and one real check-in.
      await insertMeal(id, { id: randomUUID(), eatenAt: "2026-11-24T17:00:00.000Z", localDate: "2026-11-24", mealType: "lunch", name: "Real lunch", kcal: 500, protein: 30, carbs: 50, fat: 15, portion: 1, source: "quick_add", confidence: null, note: null, items: [] });
      await upsertCheckIn(id, "2026-11-24", 80);
    }
  });
  afterAll(async () => {
    await q("delete from auth.users where id = any($1)", [[alex, bea]]);
    await closeDb();
  });

  it("Load simulated example writes demo rows and turns demo mode on", async () => {
    const data = demoExample("2026-11-24");
    await loadDemo(alex, data, "America/Toronto");
    expect(await count(alex, "meals", true)).toBe(data.meals.length);
    expect(await count(alex, "weigh_ins", true)).toBe(3);
    expect((await getProfile(alex))?.demoMode).toBe(true);
    // A demo check-in on the same day as a real one is its own row (unique per user, is_demo, day).
    expect(await count(alex, "weigh_ins", false)).toBe(1);
  });

  it("loading again replaces the example instead of doubling it", async () => {
    const data = demoExample("2026-11-24");
    await loadDemo(alex, data, "America/Toronto");
    expect(await count(alex, "meals", true)).toBe(data.meals.length);
  });

  it("Start fresh deletes only the demo rows: every real row stays, and nobody else's is touched", async () => {
    await loadDemo(bea, demoExample("2026-11-24"), "America/Toronto");
    await clearDemo(alex);
    expect([await count(alex, "meals", true), await count(alex, "weigh_ins", true)]).toEqual([0, 0]);
    expect([await count(alex, "meals", false), await count(alex, "weigh_ins", false)]).toEqual([1, 1]);
    expect((await getProfile(alex))?.demoMode).toBe(false);
    expect(await count(bea, "meals", true)).toBeGreaterThan(100);
    expect([await count(bea, "meals", false), await count(bea, "weigh_ins", false)]).toEqual([1, 1]);
  });
});

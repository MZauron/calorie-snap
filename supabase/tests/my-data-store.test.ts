// T22: the download has all of one person's real data and nothing else; deleting an account leaves no row for that person.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { deleteAccount } from "@/lib/db/accounts";
import { adminClient } from "@/lib/db/admin";
import { loadDemo } from "@/lib/db/demo";
import { readMyData } from "@/lib/db/my-data";
import { demoExample } from "@/lib/demo/example";
import { myDataFile } from "@/lib/domain/my-data";
import { apiEnabled, buildWorld, closeDb, destroyWorld, q, type World } from "./helpers";

/** How many rows each table holds for a user: every table in `public` with a user_id, the profile, and the sign-in tables. */
async function rowsOf(userId: string): Promise<Record<string, number>> {
  const tables = await q<{ name: string }>(
    `select c.table_schema || '.' || c.table_name as name from information_schema.columns c
     join information_schema.tables t using (table_schema, table_name)
     where c.column_name = 'user_id' and t.table_type = 'BASE TABLE' and c.table_schema in ('public', 'auth') order by 1`,
  );
  const checks = [...tables.map((t) => [t.name, "user_id"]), ["public.profiles", "id"], ["auth.users", "id"]] as const;
  const found: Record<string, number> = {};
  for (const [table, column] of checks) {
    found[table!] = (await q<{ n: number }>(`select count(*)::int as n from ${table} where ${column}::text = $1`, [userId]))[0]!.n;
  }
  return found;
}

describe.skipIf(!apiEnabled)("Download my data and Delete my account", () => {
  let w: World;
  beforeAll(async () => {
    w = await buildWorld();
    await loadDemo(w.alex, demoExample("2026-11-24"), "America/Toronto");
  });
  afterAll(async () => {
    await destroyWorld(w);
    await closeDb();
  });

  it("has Alex's real data only: no example, no scans, no ids, nothing of Bea's", async () => {
    const file = myDataFile(await readMyData(w.alex), new Date());
    expect(file.profile).toMatchObject({ sex: "male", ageYears: 32, startWeightKg: 86, goalWeightKg: 75 });
    expect(file.foods.map((f) => f.name).sort()).toEqual(["Chicken", "Rice"]);
    expect(file.meals.map((m) => [m.name, m.note, m.items.map((i) => i.name)])).toEqual([
      ["Greek yogurt & berries", null, []],
      ["Chicken burrito bowl", "Cooked in oil", ["Burrito bowl", "Cooking oil"]],
    ]);
    expect(file.checkIns.map((c) => [c.day, c.weightKg])).toEqual([["2026-09-29", 86], ["2026-11-10", 83.1]]);
    const text = JSON.stringify(file);
    for (const hidden of [w.alex, w.bea, w.lunch, "Tofu", "model-x", "token", "scan", "demo"]) expect(text).not.toContain(hidden);
  });

  it("has every meal past the API's 1000-row limit, each once", async () => {
    await q(
      `insert into meals (user_id, eaten_at, local_date, meal_type, name, kcal, source)
       select $1, '2026-10-01 12:00+00', '2026-10-01', 'snack', 'Bulk ' || n, 100, 'quick_add' from generate_series(1, 1200) n`,
      [w.bea],
    );
    const { meals } = await readMyData(w.bea);
    expect(meals).toHaveLength(1201);
    expect(new Set(meals.map((m) => m.name)).size).toBe(1201);
  });

  it("deleting an account leaves no row of that person's, and everything of everyone else's", async () => {
    // Made through Supabase's own API: its sign-in service can't see a user inserted with SQL.
    const made = await adminClient().auth.admin.createUser({ email: `cleo-${w.tag}@example.test`, email_confirm: true });
    const cleo = made.data.user!.id;
    try {
      await q("insert into profiles (id) values ($1)", [cleo]);
      await q("insert into liked_foods (user_id, name) values ($1, 'Rice')", [cleo]);
      await q(
        `with meal as (insert into meals (user_id, eaten_at, local_date, meal_type, name, kcal, source) values ($1, now(), '2026-11-24', 'lunch', 'Bowl', 500, 'search') returning id)
         insert into meal_items (meal_id, user_id, position, name, kcal, origin) select id, $1, 0, 'Rice', 500, 'catalog' from meal`,
        [cleo],
      );
      await q("insert into weigh_ins (user_id, measured_on, weight_kg) values ($1, '2026-11-24', 80)", [cleo]);
      await q("insert into scans (user_id, outcome) values ($1, 'ok')", [cleo]);
      await loadDemo(cleo, demoExample("2026-11-24"), "America/Toronto");

      const before = await rowsOf(cleo);
      for (const table of ["public.profiles", "public.liked_foods", "public.meals", "public.meal_items", "public.weigh_ins", "public.scans", "auth.users", "auth.identities"])
        expect(before[table], table).toBeGreaterThan(0);
      const others = [await rowsOf(w.alex), await rowsOf(w.bea)];
      expect(await deleteAccount(cleo)).toBe(true);
      expect(Object.entries(await rowsOf(cleo)).filter(([, n]) => n > 0)).toEqual([]);
      expect([await rowsOf(w.alex), await rowsOf(w.bea)]).toEqual(others);
    } finally {
      await q("delete from auth.users where id = $1", [cleo]);
    }
  });

  it("says when there was no account to delete", async () => {
    expect(await deleteAccount(randomUUID())).toBe(false);
  });
});

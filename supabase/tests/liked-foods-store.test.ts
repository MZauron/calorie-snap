// src/lib/db/liked-foods.ts against the local Supabase API with the service role: every query is scoped to the user it is given.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { deleteFood, insertFood, listFoods } from "@/lib/db/liked-foods";
import { apiEnabled, closeDb, q } from "./helpers";

describe.skipIf(!apiEnabled)("liked_foods repository", () => {
  const alex = randomUUID();
  const bea = randomUUID();
  beforeAll(async () => {
    for (const id of [alex, bea]) {
      await q("insert into auth.users (id, email) values ($1, $2)", [id, `${id}@example.test`]);
      await q("insert into profiles (id) values ($1)", [id]);
    }
  });
  afterAll(async () => {
    await q("delete from auth.users where id = any($1)", [[alex, bea]]);
    await closeDb();
  });

  it("adds, lists in order and reports a duplicate in any case", async () => {
    expect(await insertFood(alex, "Chicken")).toBe("added");
    expect(await insertFood(alex, "Rice")).toBe("added");
    expect(await insertFood(alex, "CHICKEN")).toBe("duplicate");
    expect((await listFoods(alex)).map((f) => f.name)).toEqual(["Chicken", "Rice"]);
  });

  it("lists only the user's own foods", async () => {
    await insertFood(bea, "Tofu");
    expect((await listFoods(alex)).map((f) => f.name)).toEqual(["Chicken", "Rice"]);
    expect((await listFoods(bea)).map((f) => f.name)).toEqual(["Tofu"]);
  });

  it("a delete with another user's food id removes nothing", async () => {
    const tofu = (await listFoods(bea))[0]!;
    await deleteFood(alex, tofu.id);
    expect((await listFoods(bea)).map((f) => f.name)).toEqual(["Tofu"]);
  });

  it("deletes the user's own food", async () => {
    const rice = (await listFoods(alex)).find((f) => f.name === "Rice")!;
    await deleteFood(alex, rice.id);
    expect((await listFoods(alex)).map((f) => f.name)).toEqual(["Chicken"]);
  });
});

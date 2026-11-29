import { describe, expect, it } from "vitest";
import { addFood, removeFood, type FoodStore } from "./foods";

/** An in-memory liked_foods with the database's rules: one name per user in any case, deletes scoped to the user. */
function fakeStore(rows: { id: string; userId: string; name: string }[] = []): FoodStore & { rows: typeof rows } {
  let next = 1;
  return {
    rows,
    async listFoods(userId) {
      return rows.filter((r) => r.userId === userId).map(({ id, name }) => ({ id, name }));
    },
    async insertFood(userId, name) {
      if (rows.some((r) => r.userId === userId && r.name.toLowerCase() === name.toLowerCase())) return "duplicate";
      rows.push({ id: `00000000-0000-4000-8000-${String(next++).padStart(12, "0")}`, userId, name });
      return "added";
    },
    async deleteFood(userId, foodId) {
      const i = rows.findIndex((r) => r.userId === userId && r.id === foodId);
      if (i >= 0) rows.splice(i, 1);
    },
  };
}

const ALEX = "aaaaaaaa-0000-4000-8000-000000000001";
const BEA = "bbbbbbbb-0000-4000-8000-000000000002";

describe("addFood (CS-18)", () => {
  it("adds a food, trimmed, and says what was saved", async () => {
    const store = fakeStore();
    expect(await addFood(store, ALEX, "  Greek   yogurt ")).toEqual({ decision: { ok: true, errors: [] }, name: "Greek yogurt" });
    expect(store.rows).toMatchObject([{ userId: ALEX, name: "Greek yogurt" }]);
  });
  it("refuses a duplicate in another case", async () => {
    const store = fakeStore();
    await addFood(store, ALEX, "Chicken");
    expect((await addFood(store, ALEX, "chicken")).decision.errors).toEqual([{ code: "FOOD_DUPLICATE", field: "name" }]);
    expect(store.rows).toHaveLength(1);
  });
  it("still refuses when the database catches the duplicate (two taps at once)", async () => {
    const store = fakeStore();
    const racing: FoodStore = { ...store, listFoods: async () => [], insertFood: store.insertFood, deleteFood: store.deleteFood };
    await addFood(store, ALEX, "Rice");
    expect((await addFood(racing, ALEX, "RICE")).decision.errors).toEqual([{ code: "FOOD_DUPLICATE", field: "name" }]);
  });
  it("refuses an empty name", async () => {
    const store = fakeStore();
    expect((await addFood(store, ALEX, "   ")).decision.errors).toEqual([{ code: "FOOD_EMPTY", field: "name" }]);
    expect(store.rows).toHaveLength(0);
  });
  it("refuses a 101st food", async () => {
    const store = fakeStore(Array.from({ length: 100 }, (_, i) => ({ id: `id-${i}`, userId: ALEX, name: `Food ${i}` })));
    expect((await addFood(store, ALEX, "Jam")).decision.errors).toEqual([{ code: "FOOD_LIST_FULL" }]);
    expect(store.rows).toHaveLength(100);
  });
  it("another person's list doesn't count", async () => {
    const store = fakeStore([{ id: "x", userId: BEA, name: "Chicken" }]);
    expect((await addFood(store, ALEX, "Chicken")).decision.ok).toBe(true);
  });
});

describe("removeFood", () => {
  it("removes one of the user's own foods", async () => {
    const store = fakeStore();
    await addFood(store, ALEX, "Chicken");
    await addFood(store, ALEX, "Rice");
    await removeFood(store, ALEX, store.rows[0]!.id);
    expect(store.rows.map((r) => r.name)).toEqual(["Rice"]);
  });
  it("ignores another user's food id", async () => {
    const store = fakeStore();
    await addFood(store, BEA, "Tofu");
    await removeFood(store, ALEX, store.rows[0]!.id);
    expect(store.rows).toMatchObject([{ userId: BEA, name: "Tofu" }]);
  });
  it("ignores something that isn't an id", async () => {
    const store = fakeStore();
    await addFood(store, ALEX, "Chicken");
    for (const junk of ["", "1", "' or 1=1 --", "*"]) await removeFood(store, ALEX, junk);
    expect(store.rows).toHaveLength(1);
  });
});

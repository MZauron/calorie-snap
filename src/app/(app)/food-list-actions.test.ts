import { beforeEach, describe, expect, it, vi } from "vitest";
import { enCA } from "@/lib/i18n/en-CA";

const SIGNED_IN = "aaaaaaaa-0000-4000-8000-000000000001";
const OTHER = "bbbbbbbb-0000-4000-8000-000000000002";
const store = { listFoods: vi.fn(async (): Promise<{ id: string; name: string }[]> => []), insertFood: vi.fn(async () => "added" as const), deleteFood: vi.fn(async () => {}) };

vi.mock("@/lib/auth/require-user", () => ({ requireUser: async () => ({ id: SIGNED_IN }), requireEditableUser: async () => ({ id: SIGNED_IN }) }));
vi.mock("@/lib/db/liked-foods", () => store);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { addFoodAction, removeFoodAction } = await import("./food-list-actions");

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

beforeEach(() => vi.clearAllMocks());

describe("the food list actions", () => {
  it("add saves to the signed-in user's list, whatever user id the form sends", async () => {
    const state = await addFoodAction({ round: 0 }, form({ name: " Chicken ", userId: OTHER, user_id: OTHER }));
    expect(state).toEqual({ round: 1, added: "Chicken" });
    expect(store.insertFood).toHaveBeenCalledExactlyOnceWith(SIGNED_IN, "Chicken");
  });
  it("add shows the rule's message and keeps what was typed when it refuses", async () => {
    store.listFoods.mockResolvedValueOnce([{ id: "x", name: "Chicken" }]);
    expect(await addFoodAction({ round: 3 }, form({ name: "chicken" }))).toEqual({ round: 3, error: enCA.errors.FOOD_DUPLICATE, typed: "chicken" });
    expect(await addFoodAction({ round: 3 }, form({ name: "" }))).toEqual({ round: 3, error: enCA.errors.FOOD_EMPTY, typed: "" });
    expect(store.insertFood).not.toHaveBeenCalled();
  });
  it("remove is scoped to the signed-in user: another user's food id is passed only as a hint, with this user's id", async () => {
    const food = "cccccccc-0000-4000-8000-000000000003";
    await removeFoodAction(form({ foodId: food, userId: OTHER }));
    expect(store.deleteFood).toHaveBeenCalledExactlyOnceWith(SIGNED_IN, food);
  });
});

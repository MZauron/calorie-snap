import { describe, expect, it, vi } from "vitest";

const SIGNED_IN = "aaaaaaaa-0000-4000-8000-000000000001";
const OTHER = "bbbbbbbb-0000-4000-8000-000000000002";
const store = { deleteMeal: vi.fn(async () => null), insertMeal: vi.fn(async () => "inserted" as const), listMealsForDay: vi.fn() };
vi.mock("@/lib/auth/require-user", () => ({ requireUser: async () => ({ id: SIGNED_IN }), requireEditableUser: async () => ({ id: SIGNED_IN }) }));
vi.mock("@/lib/db/meals", () => store);
vi.mock("@/lib/db/profiles", () => ({ getProfile: async () => ({ id: SIGNED_IN, timezone: "America/Toronto", eligibleConfirmedAt: null }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { removeMealAction, restoreMealAction } = await import("./actions");

describe("Today's actions", () => {
  it("× deletes with the signed-in user's id", async () => {
    const id = "11111111-0000-4000-8000-000000000001";
    await removeMealAction(id);
    expect(store.deleteMeal).toHaveBeenCalledExactlyOnceWith(SIGNED_IN, id);
  });
  it("Undo saves for the signed-in user, whatever user the snapshot names", async () => {
    vi.useFakeTimers({ now: new Date("2026-11-24T20:00:00Z"), toFake: ["Date"] });
    const snapshot = {
      id: "11111111-0000-4000-8000-000000000001",
      userId: OTHER,
      eatenAt: "2026-11-24T17:45:00.000Z",
      localDate: "2026-11-24",
      mealType: "lunch",
      name: "Pizza",
      kcal: 640,
      protein: 20,
      carbs: 56,
      fat: 35,
      portion: 1,
      source: "photo",
      confidence: 0.87,
      note: null,
      items: [],
    };
    expect(await restoreMealAction(snapshot)).toBe(true);
    expect(store.insertMeal).toHaveBeenCalledExactlyOnceWith(SIGNED_IN, expect.not.objectContaining({ userId: OTHER }));
    vi.useRealTimers();
  });
});

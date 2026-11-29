import { describe, expect, it, vi } from "vitest";

const SIGNED_IN = "aaaaaaaa-0000-4000-8000-000000000001";
const OTHER = "bbbbbbbb-0000-4000-8000-000000000002";
const insertMeal = vi.fn(async () => "inserted" as const);
vi.mock("@/lib/auth/require-user", () => ({ requireUser: async () => ({ id: SIGNED_IN }), requireEditableUser: async () => ({ id: SIGNED_IN }) }));
vi.mock("@/lib/db/meals", () => ({ insertMeal, getMeal: async () => null }));
vi.mock("@/lib/db/profiles", () => ({ getProfile: async () => ({ id: SIGNED_IN, timezone: "America/Toronto", eligibleConfirmedAt: null }) }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));

const { addMealAction } = await import("./actions");

describe("addMealAction", () => {
  it("adds for the signed-in user, ignoring a user id and numbers sent by the page, then goes to Today", async () => {
    await expect(addMealAction({ kind: "catalog", foodId: "an-apple", portion: 1, userId: OTHER, user_id: OTHER, kcal: 1 })).rejects.toThrow("redirect:/today");
    expect(insertMeal).toHaveBeenCalledExactlyOnceWith(SIGNED_IN, expect.objectContaining({ name: "An apple", kcal: 95 }));
  });
  it("answers with a message when the rules refuse", async () => {
    insertMeal.mockClear();
    expect(await addMealAction({ kind: "quick", name: "Snack", kcal: 0, portion: 1 })).toEqual({ error: expect.any(String) });
    expect(insertMeal).not.toHaveBeenCalled();
  });
});

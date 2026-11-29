import { describe, expect, it, vi } from "vitest";

const SIGNED_IN = "aaaaaaaa-0000-4000-8000-000000000001";
const getMeal = vi.fn(async () => null);
vi.mock("@/lib/auth/require-user", () => ({ requireUser: async () => ({ id: SIGNED_IN }), requireEditableUser: async () => ({ id: SIGNED_IN }) }));
vi.mock("@/lib/db/meals", () => ({ getMeal, updateMeal: vi.fn() }));
vi.mock("@/lib/db/profiles", () => ({ getProfile: async () => ({ id: SIGNED_IN, timezone: "America/Toronto", eligibleConfirmedAt: null }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { editMealAction } = await import("./actions");

describe("editMealAction", () => {
  it("looks the meal up for the signed-in user only", async () => {
    const id = "11111111-0000-4000-8000-000000000001";
    expect(await editMealAction({ mealId: id, portion: 1, mealType: "lunch", userId: "someone-else" })).toBe(false);
    expect(getMeal).toHaveBeenCalledExactlyOnceWith(SIGNED_IN, id);
  });
});

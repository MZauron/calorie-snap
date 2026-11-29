import { describe, expect, it, vi } from "vitest";
import { enCA } from "@/lib/i18n/en-CA";

const setEligibleConfirmedAt = vi.fn(async () => {});
vi.mock("@/lib/auth/require-user", () => ({ requireUser: async () => ({ id: "signed-in-user" }), requireEditableUser: async () => ({ id: "signed-in-user" }) }));
vi.mock("@/lib/db/profiles", () => ({
  getProfile: vi.fn(),
  insertProfile: vi.fn(),
  updateTimezone: vi.fn(),
  setEligibleConfirmedAt,
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));

const { confirmEligibilityAction } = await import("./actions");

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

describe("Start: the eligibility action", () => {
  it("refuses without the tick and saves nothing (CS-01)", async () => {
    expect(await confirmEligibilityAction({}, form({}))).toEqual({ error: enCA.errors.NOT_ELIGIBLE });
    expect(setEligibleConfirmedAt).not.toHaveBeenCalled();
  });
  it("saves for the signed-in user only, ignoring any id the form sends", async () => {
    const forged = form({ eligible: "on", userId: "someone-else", user_id: "someone-else", id: "someone-else" });
    await expect(confirmEligibilityAction({}, forged)).rejects.toThrow("redirect:/profile");
    expect(setEligibleConfirmedAt).toHaveBeenCalledExactlyOnceWith("signed-in-user", expect.any(Date));
  });
});

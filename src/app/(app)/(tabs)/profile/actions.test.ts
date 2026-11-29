import { describe, expect, it, vi } from "vitest";
import { enCA } from "@/lib/i18n/en-CA";

const SIGNED_IN = "aaaaaaaa-0000-4000-8000-000000000001";
const updateProfile = vi.fn(async () => {});
vi.mock("@/lib/auth/require-user", () => ({ requireUser: async () => ({ id: SIGNED_IN }), requireEditableUser: async () => ({ id: SIGNED_IN }) }));
vi.mock("@/lib/db/weigh-ins", () => ({ latestCheckIn: async () => null }));
vi.mock("@/lib/db/profiles", () => ({
  getProfile: async () => ({ id: SIGNED_IN, timezone: "America/Toronto", eligibleConfirmedAt: "2026-11-20T10:00:00Z" }),
  getFullProfile: async () => ({
    eligibleConfirmedAt: "2026-11-20T10:00:00Z",
    sex: null,
    ageYears: null,
    ageRecordedOn: null,
    heightCm: null,
    startWeightKg: null,
    startDate: null,
    activity: "moderate",
    goalWeightKg: null,
    pace: 0.5,
  }),
  updateProfile,
}));

const { saveProfileAction } = await import("./actions");

describe("saveProfileAction", () => {
  it("saves for the signed-in user only, whatever ids the form sends", async () => {
    const result = await saveProfileAction({ sex: "male", ageYears: "42", heightCm: "178", startWeightKg: "92", activity: "moderate", goalWeightKg: "82", pace: "0.5", id: "someone-else", userId: "someone-else" });
    expect(result).toEqual({ ok: true });
    expect(updateProfile).toHaveBeenCalledExactlyOnceWith(SIGNED_IN, expect.objectContaining({ goalWeightKg: 82 }));
    expect(JSON.stringify(updateProfile.mock.calls)).not.toContain("someone-else");
  });
  it("answers with the copy for each refused field", async () => {
    updateProfile.mockClear();
    expect(await saveProfileAction({ sex: "male", ageYears: "17", heightCm: "178", startWeightKg: "92", pace: "0.5" })).toEqual({
      ok: false,
      errors: [{ field: "ageYears", message: enCA.errors.AGE_UNDER_18 }],
    });
    expect(updateProfile).not.toHaveBeenCalled();
  });
});

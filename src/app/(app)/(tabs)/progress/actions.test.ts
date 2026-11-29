import { describe, expect, it, vi } from "vitest";
import { enCA } from "@/lib/i18n/en-CA";

const SIGNED_IN = "aaaaaaaa-0000-4000-8000-000000000001";
const upsertCheckIn = vi.fn(async () => {});
vi.mock("@/lib/auth/require-user", () => ({ requireUser: async () => ({ id: SIGNED_IN }), requireEditableUser: async () => ({ id: SIGNED_IN }) }));
vi.mock("@/lib/db/weigh-ins", () => ({ upsertCheckIn }));
vi.mock("@/lib/db/profiles", () => ({ getProfile: async () => ({ id: SIGNED_IN, timezone: "America/Toronto", eligibleConfirmedAt: null }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { saveCheckInAction } = await import("./actions");
const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
};

describe("saveCheckInAction", () => {
  it("saves for the signed-in user on their day, whatever the form says about who or when", async () => {
    vi.useFakeTimers({ now: new Date("2026-11-25T03:00:00Z"), toFake: ["Date"] }); // Nov 24, 22:00 in Toronto
    expect(await saveCheckInAction({ round: 0 }, form({ weightKg: "83.1", userId: "someone-else", date: "2020-01-01" }))).toEqual({ round: 1, saved: true });
    expect(upsertCheckIn).toHaveBeenCalledExactlyOnceWith(SIGNED_IN, "2026-11-24", 83.1);
    vi.useRealTimers();
  });
  it("refuses a weight out of range", async () => {
    upsertCheckIn.mockClear();
    expect(await saveCheckInAction({ round: 2 }, form({ weightKg: "400" }))).toEqual({ round: 2, error: enCA.errors.OUT_OF_RANGE });
    expect(upsertCheckIn).not.toHaveBeenCalled();
  });
});

import { describe, expect, it, vi } from "vitest";

let demoMode = false;
vi.mock("./supabase-server", () => ({ getCurrentUser: async () => ({ id: "u1" }) }));
vi.mock("@/lib/db/profiles", () => ({ getProfile: async () => ({ id: "u1", timezone: "America/Toronto", eligibleConfirmedAt: null, demoMode }) }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`redirect:${to}`); } }));

const { requireEditableUser } = await import("./require-user");

describe("requireEditableUser (CS-21)", () => {
  it("lets a person change their data", async () => {
    demoMode = false;
    expect(await requireEditableUser()).toEqual({ id: "u1" });
  });
  it("refuses any change while the simulated example is showing", async () => {
    demoMode = true;
    await expect(requireEditableUser()).rejects.toThrow("DEMO_MODE");
  });
});

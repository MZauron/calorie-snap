import { describe, expect, it, vi } from "vitest";
import { confirmEligibility, ensureProfile, syncTimezone, type ProfileStore } from "./profile";

function store(existing: { timezone: string } | null) {
  return {
    getProfile: vi.fn<ProfileStore["getProfile"]>(async () => existing),
    insertProfile: vi.fn<ProfileStore["insertProfile"]>(async () => true),
    updateTimezone: vi.fn<ProfileStore["updateTimezone"]>(async () => {}),
    setEligibleConfirmedAt: vi.fn<ProfileStore["setEligibleConfirmedAt"]>(async () => {}),
  };
}

describe("ensureProfile", () => {
  it("creates the profile with the browser's zone on the first sign-in", async () => {
    const s = store(null);
    expect(await ensureProfile(s, "u1", "America/Vancouver")).toEqual({ created: true });
    expect(s.insertProfile).toHaveBeenCalledExactlyOnceWith("u1", "America/Vancouver");
  });
  it("uses the default zone when the browser sends nothing usable", async () => {
    for (const zone of ["", "Mars/Olympus", "x".repeat(200)]) {
      const s = store(null);
      await ensureProfile(s, "u1", zone);
      expect(s.insertProfile).toHaveBeenCalledExactlyOnceWith("u1", "America/Toronto");
    }
  });
  it("keeps a returning person's row, updating the zone only when it changed", async () => {
    const same = store({ timezone: "America/Toronto" });
    expect(await ensureProfile(same, "u1", "America/Toronto")).toEqual({ created: false });
    expect(same.updateTimezone).not.toHaveBeenCalled();
    expect(same.insertProfile).not.toHaveBeenCalled();

    const moved = store({ timezone: "America/Toronto" });
    await ensureProfile(moved, "u1", "America/Halifax");
    expect(moved.updateTimezone).toHaveBeenCalledExactlyOnceWith("u1", "America/Halifax");

    const junk = store({ timezone: "America/Halifax" });
    await ensureProfile(junk, "u1", "nowhere");
    expect(junk.updateTimezone).not.toHaveBeenCalled();
  });
});

describe("confirmEligibility (CS-01)", () => {
  const now = new Date("2026-11-29T15:00:00Z");
  it("refuses without the tick and saves nothing", async () => {
    const s = store({ timezone: "America/Toronto" });
    expect(await confirmEligibility(s, "u1", false, now)).toEqual({ ok: false, errors: [{ code: "NOT_ELIGIBLE", field: "eligible" }] });
    expect(s.setEligibleConfirmedAt).not.toHaveBeenCalled();
  });
  it("stores the time of the confirmation", async () => {
    const s = store({ timezone: "America/Toronto" });
    expect((await confirmEligibility(s, "u1", true, now)).ok).toBe(true);
    expect(s.setEligibleConfirmedAt).toHaveBeenCalledExactlyOnceWith("u1", now);
  });
});

describe("syncTimezone", () => {
  it("updates the saved zone when the browser's differs, and only to a real zone", async () => {
    const s = store({ timezone: "America/Toronto" });
    expect(await syncTimezone(s, "u1", "America/Toronto")).toEqual({ changed: false });
    expect(await syncTimezone(s, "u1", "Mars/Olympus")).toEqual({ changed: false });
    expect(s.updateTimezone).not.toHaveBeenCalled();
    expect(await syncTimezone(s, "u1", "America/Vancouver")).toEqual({ changed: true });
    expect(s.updateTimezone).toHaveBeenCalledExactlyOnceWith("u1", "America/Vancouver");
  });
});

import { describe, expect, it, vi } from "vitest";
import { ADD_CHIPS } from "@/lib/catalog/add-chips";
import { fakeNoteAi } from "@/lib/integrations/ai/fake";
import { FAKE_REPLIES } from "@/lib/integrations/vision/fake";
import type { NoteAi } from "@/lib/integrations/ai/types";
import type { Photo, Vision } from "@/lib/integrations/vision/types";
import { addItem, applyChip, applyKcalNote, applyReestimate, parseEstimate, removeItem, setPortion, swapItem, type Estimate } from "@/lib/rules/estimate";
import { png } from "../../../tests/support/png";
import type { MealSnapshot } from "./meals";
import { estimatePhoto, reestimateWithNote, saveEstimate, MAX_PHOTO_BYTES, type ScanStore } from "./scan";

const ALEX = "aaaaaaaa-0000-4000-8000-000000000001";
const ZONE = "America/Toronto";
const NOW = new Date("2026-11-24T17:30:00Z"); // 12:30 in Toronto
const photo = { bytes: new Uint8Array([1, 2, 3]), mediaType: "image/jpeg" };

function scans(used = 0) {
  const rows: Parameters<ScanStore["recordScan"]>[1][] = [];
  const since: Date[] = [];
  const store: ScanStore = {
    countScansSince: async (_u, s) => {
      since.push(s);
      return used;
    },
    recordScan: async (_u, scan) => {
      rows.push(scan);
    },
  };
  return { store, rows, since };
}
const replying = (reply: unknown): Vision => ({ estimate: vi.fn(async () => ({ ok: true as const, reply, model: "fake", inputTokens: 1500, outputTokens: 300 })) });

describe("estimatePhoto (CS-14, Q8)", () => {
  it("an estimate, with one scans row per attempt (model and tokens, never the photo or the reply)", async () => {
    const s = scans();
    const result = await estimatePhoto({ scans: s.store, vision: replying(FAKE_REPLIES[0]), scansPerDay: 30 }, ALEX, photo, NOW, ZONE);
    expect(result).toMatchObject({ ok: true, estimate: { name: "Margherita pizza, 2 slices", confidence: 0.87 } });
    expect(s.rows).toEqual([{ outcome: "ok", model: "fake", inputTokens: 1500, outputTokens: 300 }]);
    expect(s.since).toEqual([new Date("2026-11-24T05:00:00Z")]); // the limit counts the person's day
  });
  it("low confidence and no food are their own outcomes", async () => {
    const low = scans();
    expect(await estimatePhoto({ scans: low.store, vision: replying(FAKE_REPLIES[2]), scansPerDay: 30 }, ALEX, photo, NOW, ZONE)).toMatchObject({ ok: true, estimate: { lowConfidence: true } });
    expect(low.rows[0]!.outcome).toBe("low_confidence");
    const none = scans();
    expect(await estimatePhoto({ scans: none.store, vision: replying(FAKE_REPLIES[3]), scansPerDay: 30 }, ALEX, photo, NOW, ZONE)).toEqual({ ok: false, code: "NO_FOOD_FOUND" });
    expect(none.rows[0]!.outcome).toBe("no_food");
  });
  it("clamps the model's numbers (CS-14)", async () => {
    const result = await estimatePhoto({ scans: scans().store, vision: replying({ name: "x", confidence: 0.9, items: [{ name: "Huge", kcal: 9000, protein: 400, carbs: -3, fat: 1 }] }), scansPerDay: 30 }, ALEX, photo, NOW, ZONE);
    expect(result.ok && result.estimate.items[0]).toMatchObject({ kcal: 3000, protein: 300, carbs: 0 });
  });
  it("the daily limit: the 31st scan is refused without asking the model", async () => {
    const s = scans(30);
    const v = replying(FAKE_REPLIES[0]);
    expect(await estimatePhoto({ scans: s.store, vision: v, scansPerDay: 30 }, ALEX, photo, NOW, ZONE)).toEqual({ ok: false, code: "SCAN_LIMIT" });
    expect(v.estimate).not.toHaveBeenCalled();
    expect(s.rows[0]!.outcome).toBe("limited");
  });
  it("a failure, a reply of the wrong shape, or something that isn't a photo is ESTIMATE_FAILED (→ Add it manually)", async () => {
    const failing: Vision = { estimate: async () => ({ ok: false, model: "m" }) };
    const throwing: Vision = { estimate: async () => Promise.reject(new Error("timeout")) };
    for (const vision of [failing, throwing, replying("pizza")]) {
      expect(await estimatePhoto({ scans: scans().store, vision, scansPerDay: 30 }, ALEX, photo, NOW, ZONE)).toEqual({ ok: false, code: "ESTIMATE_FAILED" });
    }
    const v = replying(FAKE_REPLIES[0]);
    for (const bad of [{ ...photo, mediaType: "application/pdf" }, { ...photo, bytes: new Uint8Array(0) }, { ...photo, bytes: new Uint8Array(MAX_PHOTO_BYTES + 1) }]) {
      expect(await estimatePhoto({ scans: scans().store, vision: v, scansPerDay: 30 }, ALEX, bad, NOW, ZONE)).toEqual({ ok: false, code: "ESTIMATE_FAILED" });
    }
    expect(v.estimate).not.toHaveBeenCalled();
  });
});

describe("reestimateWithNote (CS-15, Q8)", () => {
  const run = (ai: NoteAi, note: string, s = scans(), p: Photo = photo) => reestimateWithNote({ scans: s.store, ai, scansPerDay: 30 }, ALEX, p, note, NOW, ZONE);
  const reply = { name: "Bowl", confidence: 0.8, items: [{ name: "Beans", amount: "1 cup", kcal: 9999 }] };
  const ai = () => ({ reestimate: vi.fn<NoteAi["reestimate"]>(async () => ({ ok: true, reply, model: "m", inputTokens: 1600, outputTokens: 200 })) });

  it("sends only the photo and the note; clamps the reply; writes a scans row", async () => {
    const s = scans();
    const a = ai();
    expect(await run(a, "  no   rice ", s)).toEqual([{ name: "Beans", amount: "1 cup", kcal: 3000, protein: 0, carbs: 0, fat: 0 }]);
    expect(a.reestimate).toHaveBeenCalledExactlyOnceWith({ photo, note: "no rice" });
    expect(s.rows).toEqual([{ outcome: "ok", model: "m", inputTokens: 1600, outputTokens: 200 }]);
  });
  it("counts towards the daily limit: past it, no call", async () => {
    const s = scans(30);
    const a = ai();
    expect(await run(a, "no rice", s)).toBeNull();
    expect(a.reestimate).not.toHaveBeenCalled();
    expect(s.rows.map((r) => r.outcome)).toEqual(["limited"]);
  });
  it("no call for an empty, too long or +N kcal note, or a photo that isn't one", async () => {
    const a = ai();
    for (const note of ["", " ", "x".repeat(201), "+150 kcal"]) expect(await run(a, note)).toBeNull();
    expect(await run(a, "no rice", scans(), { bytes: new Uint8Array(0), mediaType: "" })).toBeNull();
    expect(a.reestimate).not.toHaveBeenCalled();
  });
  it("null when the model can't use the note; tokens already used are still recorded", async () => {
    const s = scans();
    expect(await run({ reestimate: async () => ({ ok: false, model: "m", inputTokens: 1600, outputTokens: 5 }) }, "no rice", s)).toBeNull();
    expect(await run({ reestimate: async () => Promise.reject(new Error("down")) }, "no rice", s)).toBeNull();
    expect(await run({ reestimate: async () => ({ ok: true, reply: { name: "", confidence: 1, items: [] }, model: "m", inputTokens: 1, outputTokens: 1 }) }, "no rice", s)).toBeNull();
    expect(s.rows.map((r) => [r.outcome, r.inputTokens])).toEqual([["failed", 1600], ["failed", null], ["no_food", 1]]);
  });
  it("what the person added stays; what came from the photo is replaced", async () => {
    const p = parseEstimate(FAKE_REPLIES[0]);
    if (!p.ok) throw new Error("fixture");
    const before = addItem(applyChip(swapItem(p.estimate, 0), "cooked_in_oil", "Cooked in oil"), ADD_CHIPS[0]!.item);
    const items = await run(fakeNoteAi, "no crust", scans(), { bytes: png(40, 40), mediaType: "image/png" });
    const after = applyReestimate(before, items!, "no crust");
    expect(after.items.map((i) => [i.name, i.origin])).toEqual([
      ["Thin-crust pizza", "model"],
      ["Oil drizzle", "model"],
      ["Cooking oil", "adjustment"],
      [ADD_CHIPS[0]!.item.name, "added"],
    ]);
    expect(after.notes).toEqual(["Cooked in oil", "no crust"]);
  });
});

describe("saveEstimate (CS-15, CS-19)", () => {
  const pizza = (): Estimate => {
    const p = parseEstimate(FAKE_REPLIES[0]);
    if (!p.ok) throw new Error("fixture");
    return p.estimate;
  };
  const save = async (e: Estimate, mealType?: "dinner") => {
    const saved: MealSnapshot[] = [];
    const decision = await saveEstimate({ insertMeal: async (_u, m) => (saved.push(m), "inserted") }, ALEX, JSON.parse(JSON.stringify(e)), mealType, NOW, ZONE, () => "11111111-0000-4000-8000-000000000001");
    return { decision, meal: saved[0] };
  };

  it("CS-15a Cooked in oil on the pizza: saved at 640 kcal, fat 35 g, with the note and the items", async () => {
    const { decision, meal } = await save(applyChip(pizza(), "cooked_in_oil", "Cooked in oil"));
    expect(decision.ok).toBe(true);
    expect(meal).toMatchObject({ name: "Margherita pizza, 2 slices", kcal: 640, fat: 35, source: "photo", confidence: 0.87, note: "Cooked in oil", mealType: "lunch", localDate: "2026-11-24" });
    expect(meal!.items.map((i) => [i.name, i.kcal, i.origin])).toEqual([
      ["Thin-crust pizza", 480, "model"],
      ["Oil drizzle", 40, "model"],
      ["Cooking oil", 120, "adjustment"],
    ]);
  });
  it("every note chip changes what's saved", async () => {
    const kcal = async (id: Parameters<typeof applyChip>[1]) => (await save(applyChip(pizza(), id, id))).meal!.kcal;
    expect([await kcal("butter"), await kcal("extra_cheese"), await kcal("extra_sauce"), await kcal("bigger_portion"), await kcal("smaller_portion"), await kcal("didnt_finish")]).toEqual([
      620, 630, 580, 650, 390, 390,
    ]);
  });
  it("Swap, ×, an add chip, +N kcal and the portion are all in the saved meal", async () => {
    let e = swapItem(pizza(), 0); // 560 + 40
    e = removeItem(e, 1); // 560
    e = addItem(e, ADD_CHIPS[2]!.item); // + bread 110 = 670
    e = applyKcalNote(e, 50, "+50 kcal"); // the offset isn't scaled
    e = setPortion(e, 1.5); // 670 × 1.5 + 50 = 1055
    const { meal } = await save(e, "dinner");
    expect(meal).toMatchObject({ kcal: 1055, portion: 1.5, mealType: "dinner", note: "+50 kcal" });
    expect(meal!.items.map((i) => [i.name, i.origin])).toEqual([
      ["Regular-crust pizza", "swap"],
      ["Side of bread", "added"],
    ]);
  });
  it("checks what comes back from the page again: clamps items, refuses a meal over the limit or the wrong shape", async () => {
    const e = pizza();
    const tampered = { ...e, items: [{ ...e.items[0]!, kcal: 99999 }] };
    expect((await save(tampered as Estimate)).meal!.kcal).toBe(3000);
    expect((await save(setPortion({ ...e, items: [{ ...e.items[0]!, kcal: 3000 }] }, 2))).decision.errors).toEqual([{ code: "MEAL_INVALID", field: "kcal" }]);
    expect((await save({ ...e, portion: 1.1 })).decision.errors).toEqual([{ code: "MEAL_INVALID", field: "portion" }]);
    expect((await save({ ...e, chips: ["dance"] } as unknown as Estimate)).decision.ok).toBe(false);
    expect((await save({ ...e, items: [] })).decision.ok).toBe(false);
  });
});

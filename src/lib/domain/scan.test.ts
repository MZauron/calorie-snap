import { describe, expect, it, vi } from "vitest";
import { ADD_CHIPS } from "@/lib/catalog/add-chips";
import { fakeNoteAi } from "@/lib/integrations/ai/fake";
import { FAKE_REPLIES } from "@/lib/integrations/vision/fake";
import type { Vision } from "@/lib/integrations/vision/types";
import { addItem, applyChip, applyKcalNote, parseEstimate, removeItem, setPortion, swapItem, type Estimate } from "@/lib/rules/estimate";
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

describe("reestimateWithNote", () => {
  it("sends only the name, the items and the note; validates the reply", async () => {
    const ai = { reestimate: vi.fn(fakeNoteAi.reestimate) };
    const items = [{ name: "Rice", amount: "1 cup", kcal: 200, protein: 4, carbs: 45, fat: 0.4 }];
    expect(await reestimateWithNote(ai, "Bowl", items, "  less rice ")).toEqual([{ name: "Rice", amount: "1 cup", kcal: 180, protein: 3.6, carbs: 40.5, fat: 0.4 }]);
    expect(ai.reestimate).toHaveBeenCalledExactlyOnceWith({ name: "Bowl", items, note: "less rice" });
  });
  it("null when the note or the items aren't usable, or the model can't use it", async () => {
    expect(await reestimateWithNote(fakeNoteAi, "Bowl", "rice", "less rice")).toBeNull();
    expect(await reestimateWithNote(fakeNoteAi, "Bowl", [], "")).toBeNull();
    expect(await reestimateWithNote({ reestimate: async () => null }, "Bowl", [], "less rice")).toBeNull();
    expect(await reestimateWithNote({ reestimate: async () => ({ name: "x", confidence: 1, items: [] }) }, "Bowl", [], "less rice")).toBeNull();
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

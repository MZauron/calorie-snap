import { describe, expect, it } from "vitest";
import { parseEstimate } from "@/lib/rules/estimate";
import { png } from "../../../../tests/support/png";
import { FAKE_REPLIES, fakeReplyIndex, fakeVision, imageSize } from "./fake";

describe("the fake photo estimate", () => {
  it("reads a PNG's size and picks a reply by it, so a test can choose", () => {
    expect(imageSize(png(40, 30))).toEqual({ width: 40, height: 30 });
    expect([png(40, 40), png(41, 40), png(42, 40), png(43, 40)].map(fakeReplyIndex)).toEqual([0, 1, 2, 3]);
  });
  it("reads a JPEG's size from its frame header", () => {
    const sof = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x02, 0x58, 0x03, 0x20, 0x03, 0x01, 0x22, 0x00];
    expect(imageSize(new Uint8Array(sof))).toEqual({ width: 800, height: 600 });
  });
  it("falls back to a hash of the bytes, the same every time", () => {
    const junk = new Uint8Array([1, 2, 3, 4, 5]);
    expect(fakeReplyIndex(junk)).toBe(fakeReplyIndex(junk));
  });
  it("every reply passes the rules: the pizza, a bowl, a low-confidence salad, and no food", async () => {
    const results = FAKE_REPLIES.map((reply) => parseEstimate(reply));
    expect(results[0]).toMatchObject({ ok: true, estimate: { name: "Margherita pizza, 2 slices", confidence: 0.87, lowConfidence: false } });
    expect(results[1]).toMatchObject({ ok: true });
    expect(results[2]).toMatchObject({ ok: true, estimate: { lowConfidence: true } });
    expect(results[3]).toEqual({ ok: false, code: "NO_FOOD_FOUND" });
    expect(await fakeVision.estimate({ bytes: png(40, 40), mediaType: "image/png" })).toMatchObject({ ok: true, model: "fake", reply: { name: "Margherita pizza, 2 slices" } });
  });
});

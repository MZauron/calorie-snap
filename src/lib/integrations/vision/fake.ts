// The fake photo estimate (tests, phone sessions, staging until T12): fixed replies, chosen by the photo's size so a test can
// pick one (width + height, modulo the number of replies), or by a hash of its bytes when the size can't be read.
// Includes a low-confidence reply and one with no food, as CS-14 needs.
import { createHash } from "node:crypto";
import type { ModelReply } from "@/lib/rules/estimate";
import type { Photo, Vision, VisionResult } from "./types";

export const FAKE_REPLIES: readonly ModelReply[] = [
  // The prototype's pizza (CS-15a): 480 + 40 = 520 kcal, with a swap.
  {
    name: "Margherita pizza, 2 slices",
    confidence: 0.87,
    items: [
      {
        name: "Thin-crust pizza",
        amount: "2 slices",
        kcal: 480,
        protein: 20,
        carbs: 56,
        fat: 17,
        swap: { name: "Regular-crust pizza", amount: "2 slices", kcal: 560, protein: 22, carbs: 70, fat: 19 },
      },
      { name: "Oil drizzle", amount: "1 tsp", kcal: 40, protein: 0, carbs: 0, fat: 4 },
    ],
  },
  {
    name: "Chicken burrito bowl",
    confidence: 0.91,
    items: [
      { name: "Grilled chicken", amount: "120 g", kcal: 200, protein: 37, carbs: 0, fat: 4.5 },
      { name: "Rice", amount: "1 cup", kcal: 205, protein: 4, carbs: 45, fat: 0.4, swap: { name: "Brown rice", amount: "1 cup", kcal: 215, protein: 5, carbs: 45, fat: 1.8 } },
      { name: "Black beans", amount: "½ cup", kcal: 110, protein: 7, carbs: 20, fat: 0.5 },
      { name: "Salsa", amount: "¼ cup", kcal: 20, protein: 1, carbs: 4, fat: 0.1 },
      { name: "Cheese", amount: "30 g", kcal: 110, protein: 7, carbs: 0.4, fat: 9 },
    ],
  },
  // Low confidence (CS-14: under 0.5).
  {
    name: "Mixed salad",
    confidence: 0.42,
    items: [
      { name: "Greens", amount: "2 cups", kcal: 20, protein: 1.5, carbs: 4, fat: 0.2 },
      { name: "Grilled chicken", amount: "90 g", kcal: 150, protein: 28, carbs: 0, fat: 3.5, swap: { name: "Grilled tofu", amount: "100 g", kcal: 145, protein: 15, carbs: 3, fat: 8.5 } },
      { name: "Dressing", amount: "2 tbsp", kcal: 100, protein: 0, carbs: 3, fat: 10 },
    ],
  },
  // No food in the photo.
  { name: "", confidence: 0.95, items: [] },
];

/** Width and height of a JPEG or PNG, or null. */
export function imageSize(bytes: Uint8Array): { width: number; height: number } | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length > 24 && bytes[0] === 0x89 && bytes[1] === 0x50) return { width: view.getUint32(16), height: view.getUint32(20) };
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) return null;
    const marker = bytes[i + 1]!;
    const length = view.getUint16(i + 2);
    // Start of frame (baseline, progressive and the others except DHT, JPG and DAC).
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: view.getUint16(i + 5), width: view.getUint16(i + 7) };
    }
    i += 2 + length;
  }
  return null;
}

/** Which fake reply a photo gets. */
export function fakeReplyIndex(bytes: Uint8Array): number {
  const size = imageSize(bytes);
  const n = size ? size.width + size.height : createHash("sha256").update(bytes).digest().readUInt32BE(0);
  return n % FAKE_REPLIES.length;
}

export const fakeVision: Vision = {
  async estimate(photo: Photo): Promise<VisionResult> {
    return { ok: true, reply: structuredClone(FAKE_REPLIES[fakeReplyIndex(photo.bytes)]), model: "fake", inputTokens: null, outputTokens: null };
  },
};

import { describe, expect, it, vi } from "vitest";
import { readAllPages } from "./read-all-pages";

describe("readAllPages", () => {
  it("reads everything, also when the server gives fewer rows than asked for", async () => {
    const rows = Array.from({ length: 7 }, (_, i) => i);
    const read = vi.fn(async (from: number, to: number) => ({ data: rows.slice(from, Math.min(to + 1, from + 3)), error: null }));
    expect(await readAllPages("t", read)).toEqual(rows);
    expect(read.mock.calls.map(([from]) => from)).toEqual([0, 3, 6, 7]);
  });
  it("fails rather than give part of the rows", async () => {
    const read = async (from: number) => (from === 0 ? { data: [1], error: null } : { data: null, error: { code: "X1" } });
    await expect(readAllPages("meals", read)).rejects.toThrow("meals read failed: X1");
  });
});

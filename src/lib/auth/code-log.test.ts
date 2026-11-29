// From MZauron/playdate src/lib/auth/code-log.test.ts @ eeb9dd8
import { describe, expect, it } from "vitest";
import { createCodeLog } from "./code-log";

describe("createCodeLog", () => {
  it("remembers when codes went to each address, for an hour", () => {
    const log = createCodeLog();
    log.record("a@example.test", 1_000);
    log.record("a@example.test", 5_000);
    log.record("b@example.test", 2_000);
    expect(log.sentAt("a@example.test", 10_000)).toEqual([1_000, 5_000]);
    expect(log.sentAt("b@example.test", 10_000)).toEqual([2_000]);
    expect(log.sentAt("a@example.test", 1_000 + 3_600_000)).toEqual([5_000]);
    expect(log.sentAt("c@example.test", 10_000)).toEqual([]);
  });
  it("forgets the oldest addresses past its limit, so memory cannot grow without bound", () => {
    const log = createCodeLog(2);
    log.record("a", 1);
    log.record("b", 2);
    log.record("c", 3);
    expect(log.sentAt("a", 4)).toEqual([]);
    expect(log.sentAt("c", 4)).toEqual([3]);
  });
});

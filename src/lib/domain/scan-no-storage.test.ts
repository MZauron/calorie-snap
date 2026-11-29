// Q3: meal photos are never stored. Nothing on the scan path may write a file or use Supabase Storage; the photo lives in
// memory between the request and the vision integration.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "../../..");
const SCAN_PATH = ["src/app/(app)/scan", "src/lib/integrations/vision", "src/lib/integrations/ai", "src/lib/domain/scan.ts", "src/lib/db/scans.ts", "src/lib/db/meals.ts"];

function files(entry: string): string[] {
  const full = path.join(root, entry);
  if (statSync(full).isFile()) return [entry];
  return readdirSync(full).flatMap((name) => files(path.join(entry, name)));
}

const FORBIDDEN: [RegExp, string][] = [
  [/from\s+["'](node:)?fs(\/promises)?["']/, "imports fs"],
  [/require\(\s*["'](node:)?fs/, "requires fs"],
  [/\b(writeFile|writeFileSync|createWriteStream|appendFile|mkdtemp)\b/, "writes a file"],
  [/\.storage\b/, "uses Supabase Storage"],
  [/\bput(Object)?\s*\(/, "puts an object somewhere"],
  [/\blocalStorage|indexedDB|caches\.open/, "keeps data in the browser"],
];

describe("the scan path never stores a photo (Q3)", () => {
  const sources = SCAN_PATH.flatMap(files).filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.tsx?$/.test(f));
  it("covers the scan screens, the integrations and the repositories", () => {
    expect(sources.length).toBeGreaterThan(8);
    expect(sources).toContain("src/lib/integrations/vision/fake.ts");
  });
  it("no file, Storage or browser-storage call on the scan path", () => {
    const found = sources.flatMap((f) => FORBIDDEN.filter(([re]) => re.test(readFileSync(path.join(root, f), "utf8"))).map(([, why]) => `${f} ${why}`));
    expect(found).toEqual([]);
  });
});

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "../..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");

describe("the sign-in code email", () => {
  it("staging sends the same email as local development (the CLI needs a copy inside deploy/staging)", () => {
    expect(read("deploy/staging/supabase/templates/code.html")).toBe(read("supabase/templates/code.html"));
  });
  it("shows the code", () => {
    expect(read("supabase/templates/code.html")).toContain("{{ .Token }}");
  });
});

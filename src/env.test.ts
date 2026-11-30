import { describe, expect, it } from "vitest";
import { parseEnv } from "@/env";

const valid = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54621",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
  SUPABASE_SERVICE_ROLE_KEY: "service",
};

describe("parseEnv", () => {
  it("defaults NODE_ENV to development", () => {
    expect(parseEnv(valid).NODE_ENV).toBe("development");
  });

  it("fails fast and names the bad variable, not its value", () => {
    expect(() => parseEnv({ ...valid, NODE_ENV: "secret-value" })).toThrow(/NODE_ENV/);
    expect(() => parseEnv({ ...valid, NODE_ENV: "secret-value" })).not.toThrow(/secret-value/);
  });

  it("names every missing variable", () => {
    expect(() => parseEnv({})).toThrow(/NEXT_PUBLIC_SUPABASE_URL.*NEXT_PUBLIC_SUPABASE_ANON_KEY.*SUPABASE_SERVICE_ROLE_KEY/);
  });

  it("treats an empty SITE_PASSWORD as no curtain and refuses one shorter than 8 characters", () => {
    expect(parseEnv({ ...valid, SITE_PASSWORD: "" }).SITE_PASSWORD).toBeUndefined();
    expect(parseEnv({ ...valid, SITE_PASSWORD: "long-enough" }).SITE_PASSWORD).toBe("long-enough");
    expect(() => parseEnv({ ...valid, SITE_PASSWORD: "short" })).toThrow(/SITE_PASSWORD/);
  });

  it("defaults the photo estimate and the AI to the fakes, and 30 scans a day (Q8)", () => {
    const env = parseEnv(valid);
    expect([env.VISION_MODE, env.AI_MODE, env.SCANS_PER_DAY, env.ANTHROPIC_API_KEY]).toEqual(["fake", "fake", 30, undefined]);
    expect(parseEnv({ ...valid, SCANS_PER_DAY: "5", ANTHROPIC_API_KEY: "" })).toMatchObject({ SCANS_PER_DAY: 5, ANTHROPIC_API_KEY: undefined });
    expect(() => parseEnv({ ...valid, VISION_MODE: "magic" })).toThrow(/VISION_MODE/);
  });

  it("live mode needs the key and the model, and never prints the key", () => {
    for (const mode of [{ VISION_MODE: "live" }, { AI_MODE: "live" }]) {
      expect(() => parseEnv({ ...valid, ...mode })).toThrow(/ANTHROPIC_API_KEY.*ANTHROPIC_MODEL/);
      expect(() => parseEnv({ ...valid, ...mode, ANTHROPIC_API_KEY: "not-a-real-key" })).toThrow(/^Invalid environment: ANTHROPIC_MODEL$/);
      expect(parseEnv({ ...valid, ...mode, ANTHROPIC_API_KEY: "not-a-real-key", ANTHROPIC_MODEL: "some-model" }).ANTHROPIC_MODEL).toBe("some-model");
    }
  });
});

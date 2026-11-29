import { describe, expect, it } from "vitest";
import { previewAllowed } from "./allowed";

describe("/preview", () => {
  it("shows in development, and on a deployed site only behind the staging curtain", () => {
    expect(previewAllowed({ NODE_ENV: "development" })).toBe(true);
    expect(previewAllowed({ NODE_ENV: "production", SITE_PASSWORD: "tulips-42-long" })).toBe(true);
    expect(previewAllowed({ NODE_ENV: "production" })).toBe(false);
    expect(previewAllowed({ NODE_ENV: "production", SITE_PASSWORD: "" })).toBe(false);
  });
});

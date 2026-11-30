import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import manifest from "./manifest";

const png = (name: string) => readFileSync(fileURLToPath(new URL(`../../public/icons/${name}`, import.meta.url)));
/** Width and height, from the PNG header. */
const header = (file: Buffer) => ({ width: file.readUInt32BE(16), height: file.readUInt32BE(20) });

describe("web manifest", () => {
  it("opens full screen with the app's name and the forest-green theme", () => {
    const m = manifest();
    expect(m.name).toBe("Calorie Snap");
    expect(m).toMatchObject({ id: "/", start_url: "/", scope: "/", display: "standalone", theme_color: "#1F6B47" });
  });
  it("has the PNG icons Android needs to install it, each the size it says", () => {
    const icons = manifest().icons ?? [];
    expect(icons.map((i) => `${i.sizes} ${i.purpose}`)).toEqual(["192x192 any", "512x512 any", "512x512 maskable"]);
    for (const icon of icons) {
      const { width, height } = header(png(icon.src.replace("/icons/", "")));
      expect(`${width}x${height}`, icon.src).toBe(icon.sizes);
    }
  });
  it("has the 180 px iPhone icon", () => {
    expect(header(png("apple-touch-icon.png"))).toEqual({ width: 180, height: 180 });
  });
});

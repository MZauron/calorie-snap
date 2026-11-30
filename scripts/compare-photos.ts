// T12 / Q8: the test photos through two models, for comparing them. Optional: the owner started with Sonnet without it. See tests/photos/README.md.
// Without --run it only checks the list. With --run it makes PAID calls: one per photo and model (two if one is retried).
// Uses the app's own request (askForEstimate) and rules, so it measures what people will get.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { webkit } from "@playwright/test";
import { anthropicClient, askForEstimate } from "../src/lib/integrations/vision/live";
import { estimateTotals, parseEstimate } from "../src/lib/rules/estimate";

/** US$ per million tokens (Claude API prices, November 2026; check them before relying on the costs). */
const MODELS = [
  { id: "claude-sonnet-5-5", input: 2, output: 10 },
  { id: "claude-haiku-5-5", input: 0.1, output: 0.5 },
] as const;
const DIR = path.resolve(import.meta.dirname, "../tests/photos");

type Row = { file: string; name: string; kcal: number };
function readList(): Row[] {
  const list = path.join(DIR, "photos.csv");
  if (!existsSync(list)) throw new Error("tests/photos/photos.csv is missing: see tests/photos/README.md");
  const [, ...lines] = readFileSync(list, "utf8").trim().split(/\r?\n/);
  return lines.map((line, i) => {
    const [file = "", name = "", kcal = ""] = line.split(",").map((cell) => cell.trim());
    const value = Number(kcal);
    if (!file || path.basename(file) !== file || !existsSync(path.join(DIR, file))) throw new Error(`photos.csv line ${i + 2}: no such photo in tests/photos`);
    if (!name || kcal === "" || !Number.isFinite(value) || value < 0) throw new Error(`photos.csv line ${i + 2}: needs a name and your kcal`);
    return { file, name, kcal: value };
  });
}

/** Like ScanFlow's shrink(): longest side 1568 px, JPEG 0.85, drawn on a canvas (so no location or other details are kept). */
async function shrinkAll(files: string[]): Promise<Uint8Array<ArrayBuffer>[]> {
  const temp = mkdtempSync(path.join(tmpdir(), "compare-photos-"));
  const browser = await webkit.launch();
  try {
    const page = await browser.newPage();
    const photos: Uint8Array<ArrayBuffer>[] = [];
    for (const [i, file] of files.entries()) {
      // macOS reads HEIC; the browser then does what it does in the app.
      const jpeg = path.join(temp, `${i}.jpg`);
      execFileSync("sips", ["-s", "format", "jpeg", path.join(DIR, file), "--out", jpeg], { stdio: "ignore" });
      const shrunk = await page.evaluate(async (data) => {
        const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
        const bitmap = await createImageBitmap(new Blob([bytes], { type: "image/jpeg" }));
        const scale = Math.min(1, 1568 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/jpeg", 0.85).split(",")[1]!;
      }, readFileSync(jpeg).toString("base64"));
      photos.push(new Uint8Array(Buffer.from(shrunk, "base64")));
    }
    return photos;
  } finally {
    await browser.close();
    rmSync(temp, { recursive: true, force: true });
  }
}

const cell = (text: string) => text.replace(/[|\r\n]/g, " ");
const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : NaN);

async function main() {
  const rows = readList();
  console.log(`${rows.length} photos (T12 asks for 20) × ${MODELS.length} models = ${rows.length * MODELS.length} paid calls.`);
  if (!process.argv.includes("--run")) return console.log("List checked, no calls made. Add -- --run to make them.");
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY is missing from .env.local: run scripts/set-anthropic-key.sh");

  const photos = await shrinkAll(rows.map((row) => row.file));
  const client = anthropicClient(key);
  const detail = ["| # | Photo | Your kcal | Model | Its name | Name right? | Its kcal | Error | Seconds | Cost (US$) |", "|--|--|--|--|--|--|--|--|--|--|"];
  const summary = ["| Model | Answered | Average kcal error | Average % error | Average seconds | Average cost per scan (US$) |", "|--|--|--|--|--|--|"];
  for (const model of MODELS) {
    const errors: number[] = [];
    const percents: number[] = [];
    const seconds: number[] = [];
    const costs: number[] = [];
    for (const [i, row] of rows.entries()) {
      const start = performance.now();
      const result = await askForEstimate(client, model.id, { bytes: photos[i]!, mediaType: "image/jpeg" });
      const took = (performance.now() - start) / 1000;
      seconds.push(took);
      const cost = result.inputTokens != null && result.outputTokens != null ? (result.inputTokens * model.input + result.outputTokens * model.output) / 1e6 : null;
      if (cost !== null) costs.push(cost);
      const parsed = result.ok ? parseEstimate(result.reply) : null;
      const noFood = parsed !== null && !parsed.ok && parsed.code === "NO_FOOD_FOUND";
      const kcal = parsed?.ok ? estimateTotals(parsed.estimate).kcal : noFood ? 0 : null;
      if (kcal !== null) {
        errors.push(Math.abs(kcal - row.kcal));
        if (row.kcal > 0) percents.push((Math.abs(kcal - row.kcal) / row.kcal) * 100);
      }
      const name = parsed?.ok ? parsed.estimate.name : noFood ? "(no food found)" : "(failed)";
      detail.push(`| ${i + 1} | ${cell(row.name)} | ${row.kcal} | ${model.id} | ${cell(name)} | | ${kcal ?? "–"} | ${kcal === null ? "–" : kcal - row.kcal} | ${took.toFixed(1)} | ${cost?.toFixed(5) ?? "–"} |`);
      console.log(`${model.id}: ${i + 1}/${rows.length}`);
    }
    summary.push(`| ${model.id} | ${errors.length}/${rows.length} | ${mean(errors).toFixed(0)} | ${mean(percents).toFixed(0)}% | ${mean(seconds).toFixed(1)} | ${mean(costs).toFixed(5)} |`);
  }
  writeFileSync(path.join(DIR, "results.md"), [...summary, "", ...detail, ""].join("\n"));
  console.log(`\n${summary.join("\n")}\n\nEvery photo is in tests/photos/results.md (not committed).`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "failed");
  process.exitCode = 1;
});

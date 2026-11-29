// The live estimate against a stand-in for the Anthropic API: no key, no network.
import Anthropic from "@anthropic-ai/sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { modelReplySchema } from "@/lib/rules/estimate";
import { askForEstimate, SYSTEM } from "./live";

const photo = { bytes: new Uint8Array([1, 2, 3]), mediaType: "image/jpeg" };
const reply = { name: "Toast", confidence: 0.9, items: [{ name: "Toast", amount: "1 slice", kcal: 80, protein: 3, carbs: 15, fat: 1, swap: null }] };
type Sent = { url: string; body: Record<string, unknown> };

/** A real SDK client whose requests are answered here. */
function client(answer: (attempt: number) => Response | Promise<Response>) {
  const sent: Sent[] = [];
  const fetch = async (url: unknown, init?: { body?: unknown }) => {
    sent.push({ url: String(url), body: JSON.parse(String(init?.body)) as Record<string, unknown> });
    return answer(sent.length);
  };
  return { sent, api: new Anthropic({ apiKey: "not-a-real-key", maxRetries: 1, timeout: 20_000, logLevel: "off", fetch: fetch as typeof globalThis.fetch }) };
}
const message = (text: string, stop_reason = "end_turn") =>
  Response.json({
    id: "msg_1",
    type: "message",
    role: "assistant",
    model: "model-a",
    stop_reason,
    content: [{ type: "thinking", thinking: "", signature: "s" }, { type: "text", text }],
    usage: { input_tokens: 1700, output_tokens: 240 },
  });
const failure = (status: number) => Response.json({ type: "error", error: { type: "api_error", message: "private detail" } }, { status, headers: { "retry-after-ms": "1" } });

const warn = vi.spyOn(console, "warn");
beforeEach(() => void warn.mockReset().mockImplementation(() => {}));
afterEach(() => expect(JSON.stringify(warn.mock.calls)).not.toMatch(/private|no rice|Toast|AQID|not-a-real-key/));

describe("askForEstimate (T12)", () => {
  it("sends the photo and the fixed instructions, nothing else, and no sampling settings", async () => {
    const c = client(() => message(JSON.stringify(reply)));
    const result = await askForEstimate(c.api, "model-a", photo);
    expect(result).toEqual({ ok: true, reply, model: "model-a", inputTokens: 1700, outputTokens: 240 });
    expect(modelReplySchema.safeParse(reply).success).toBe(true);
    const { body } = c.sent[0]!;
    expect(Object.keys(body).sort()).toEqual(["max_tokens", "messages", "model", "output_config", "system"]);
    expect(body.system).toBe(SYSTEM);
    expect(body.messages).toEqual([{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: "image/jpeg", data: "AQID" } }] }]);
    expect(body.output_config).toMatchObject({ effort: "low", format: { type: "json_schema" } });
  });
  it("adds the note after the photo, and nothing more", async () => {
    const c = client(() => message(JSON.stringify(reply)));
    await askForEstimate(c.api, "model-a", photo, "no rice");
    const [sent] = c.sent[0]!.body.messages as { content: { type: string }[] }[];
    expect(sent!.content.map((b) => b.type)).toEqual(["image", "text"]);
    expect(sent!.content[1]).toEqual({ type: "text", text: "no rice" });
  });
  it("a photo type the API can't read (HEIC) fails without a call", async () => {
    const c = client(() => message("{}"));
    expect(await askForEstimate(c.api, "model-a", { ...photo, mediaType: "image/heic" })).toEqual({ ok: false, model: null });
    expect(c.sent).toHaveLength(0);
  });
  it("retries once, then fails; a bad key isn't retried", async () => {
    const recovers = client((n) => (n === 1 ? failure(529) : message(JSON.stringify(reply))));
    expect((await askForEstimate(recovers.api, "model-a", photo)).ok).toBe(true);
    expect(recovers.sent).toHaveLength(2);
    const down = client(() => failure(500));
    expect(await askForEstimate(down.api, "model-a", photo)).toEqual({ ok: false, model: "model-a" });
    expect(down.sent).toHaveLength(2);
    const badKey = client(() => failure(401));
    expect((await askForEstimate(badKey.api, "model-a", photo)).ok).toBe(false);
    expect(badKey.sent).toHaveLength(1);
    expect(warn.mock.calls.map(([line]) => line as string)).toEqual(["[vision] failed: 500", "[vision] failed: 401"]);
  });
  it("a refusal, a cut-off reply or one that isn't JSON fails, with its tokens", async () => {
    for (const answer of [() => message("", "refusal"), () => message('{"name":', "max_tokens"), () => message("Toast, 80 kcal")]) {
      expect(await askForEstimate(client(answer).api, "model-a", photo)).toEqual({ ok: false, model: "model-a", inputTokens: 1700, outputTokens: 240 });
    }
  });
});

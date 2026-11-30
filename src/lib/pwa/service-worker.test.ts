// The service worker run in a stand-in browser: it keeps the offline page only and steps in only when a page can't be reached.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { enCA } from "@/lib/i18n/en-CA";
import { offlinePage } from "./offline-page";
import { serviceWorker } from "./service-worker";

type Handler = (event: Record<string, unknown>) => void;
const offlineCopy = new Response("offline");
let handlers: Record<string, Handler>;
let added: string[];
let deleted: string[];
let names: string[];
const network = vi.fn();

function start(source: string) {
  handlers = {};
  added = [];
  deleted = [];
  const self = { addEventListener: (type: string, h: Handler) => (handlers[type] = h), skipWaiting: async () => {}, clients: { claim: async () => {} } };
  const caches = {
    open: async (name: string) => ({ add: async (r: { url: string }) => void added.push(`${name} ${r.url}`) }),
    keys: async () => names,
    delete: async (name: string) => void deleted.push(name),
    match: async (url: string) => (url === "/offline.html" ? offlineCopy : undefined),
  };
  class FakeRequest {
    constructor(readonly url: string) {}
  }
  new Function("self", "caches", "fetch", "Request", source)(self, caches, network, FakeRequest);
}

async function run(type: string) {
  let work: Promise<unknown> = Promise.resolve();
  handlers[type]!({ waitUntil: (p: Promise<unknown>) => (work = p) });
  await work;
}

/** What the worker answers, or null when it leaves the request to the browser. */
function ask(path: string, request: { mode?: string; method?: string } = {}) {
  let answer: Promise<Response> | null = null;
  handlers.fetch!({
    request: { url: `https://app.example.test${path}`, mode: "navigate", method: "GET", ...request },
    respondWith: (p: Promise<Response>) => (answer = p),
  });
  return answer as Promise<Response> | null;
}

describe("the service worker", () => {
  beforeEach(() => {
    network.mockReset();
    names = [];
    start(serviceWorker("<p>one</p>"));
  });

  it("keeps the offline page and nothing else", async () => {
    await run("install");
    network.mockResolvedValue(new Response("today"));
    await ask("/today");
    expect(added).toEqual([expect.stringMatching(/^calorie-snap-offline-[0-9a-f]{12} \/offline\.html$/)]);
  });

  it("shows pages from the network, and the offline page when they can't be reached", async () => {
    const page = new Response("today");
    network.mockResolvedValueOnce(page).mockRejectedValueOnce(new TypeError("offline"));
    expect(await ask("/today")).toBe(page);
    expect(await ask("/today")).toBe(offlineCopy);
  });

  it("leaves actions, photos, downloads and files to the browser", () => {
    expect(ask("/scan", { mode: "cors", method: "POST" })).toBeNull();
    expect(ask("/today", { method: "POST" })).toBeNull();
    expect(ask("/api/my-data")).toBeNull();
    expect(ask("/_next/static/x.js", { mode: "no-cors" })).toBeNull();
    expect(network).not.toHaveBeenCalled();
  });

  it("uses a new cache when the offline page changes, and removes only its own old ones", async () => {
    await run("install");
    const old = added[0]!.split(" ")[0]!;
    start(serviceWorker("<p>two</p>"));
    await run("install");
    const current = added[0]!.split(" ")[0]!;
    expect(current).not.toBe(old);
    names = [old, current, "something-else"];
    await run("activate");
    expect(deleted).toEqual([old]);
  });
});

describe("the offline page", () => {
  it("has the copy and loads nothing else", () => {
    const page = offlinePage();
    for (const text of [enCA.offline.title, enCA.offline.retry]) expect(page).toContain(text);
    expect(page).not.toMatch(/<script|<link|<img|src=|url\(|@import/);
  });
});

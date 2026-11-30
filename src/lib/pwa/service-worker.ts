// The service worker (T21): it keeps ONE thing, the offline page, and shows it when a page can't be reached. It never keeps a
// page, an answer or a photo: meals and weights are health information (CLAUDE.md "Privacy"). No offline logging yet.
import { createHash } from "node:crypto";

export const OFFLINE_URL = "/offline.html";

/** The script. Its cache is named after the offline page's content, so a changed page makes browsers fetch it again. */
export function serviceWorker(offlineHtml: string): string {
  const version = createHash("sha256").update(offlineHtml).digest("hex").slice(0, 12);
  return `const PREFIX = "calorie-snap-offline-";
const CACHE = PREFIX + "${version}";
const OFFLINE = "${OFFLINE_URL}";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.add(new Request(OFFLINE, { cache: "reload" }))).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

// Page loads only, straight from the network. Everything else (actions, photos, downloads, files) is left to the browser.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.mode !== "navigate" || request.method !== "GET" || new URL(request.url).pathname.startsWith("/api/")) return;
  event.respondWith(fetch(request).catch(async () => (await caches.match(OFFLINE)) ?? Response.error()));
});
`;
}

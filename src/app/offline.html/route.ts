import { offlinePage } from "@/lib/pwa/offline-page";

// The service worker saves this page when it's installed. Its name has an extension, so it's outside the staging curtain
// (src/proxy.ts); it's the same for everyone.
export const dynamic = "force-static";

export function GET() {
  return new Response(offlinePage(), { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" } });
}

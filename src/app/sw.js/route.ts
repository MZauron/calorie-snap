import { offlinePage } from "@/lib/pwa/offline-page";
import { serviceWorker } from "@/lib/pwa/service-worker";

// At the root so it covers every page. Never kept by the browser's own cache: a new version is picked up on the next visit.
export const dynamic = "force-static";

export function GET() {
  return new Response(serviceWorker(offlinePage()), { headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache" } });
}

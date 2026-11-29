// From MZauron/playdate src/app/api/my-data/route.ts @ eeb9dd8 (problems go back to Profile instead of answering in JSON).
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/supabase-server";
import { readMyData } from "@/lib/db/my-data";
import { myDataFile } from "@/lib/domain/my-data";
import { createRateLimiter } from "@/platform/rate-limit";

export const dynamic = "force-dynamic";

const limiter = createRateLimiter({ max: 5, windowMs: 10 * 60_000 });

// Download my data (T22), from Profile: only the signed-in person's own data, as a JSON file. Allowed while the simulated example
// is showing (it changes nothing, and the example isn't in it). Nothing is logged but what happened.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!limiter.hit(user.id).ok) redirect("/profile?download=wait#your-data");
  const now = new Date();
  const rows = await readMyData(user.id).catch(() => null);
  if (!rows) {
    console.error("[my-data] read failed");
    redirect("/profile?download=failed#your-data");
  }
  console.info("[my-data] exported");
  return new NextResponse(JSON.stringify(myDataFile(rows, now), null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="calorie-snap-my-data-${now.toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

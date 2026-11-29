// The scans table: one row per photo attempt, for the daily limit and costs (CS-14, Q8). No image, no reply. Server only.
import "server-only";
import { adminClient } from "./admin";

export type ScanOutcome = "ok" | "low_confidence" | "no_food" | "failed" | "limited";

export async function countScansSince(userId: string, since: Date): Promise<number> {
  const { count, error } = await adminClient()
    .from("scans")
    .select("id", { head: true, count: "exact" })
    .eq("user_id", userId)
    .neq("outcome", "limited")
    .gte("created_at", since.toISOString());
  if (error) throw new Error(`scans read failed: ${error.code}`);
  return count ?? 0;
}

export async function recordScan(
  userId: string,
  scan: { outcome: ScanOutcome; model: string | null; inputTokens: number | null; outputTokens: number | null },
): Promise<void> {
  const { error } = await adminClient()
    .from("scans")
    .insert({ user_id: userId, outcome: scan.outcome, model: scan.model, input_tokens: scan.inputTokens, output_tokens: scan.outputTokens });
  if (error) throw new Error(`scans insert failed: ${error.code}`);
}

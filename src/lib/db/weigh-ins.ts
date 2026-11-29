// The weigh_ins table (CS-11, CS-13). Server only; every query is scoped to the user it is given.
import "server-only";
import type { IsoDate } from "@/lib/rules/types";
import { adminClient } from "./admin";

/** The most recent real check-in (not the simulated example's), or null. */
export async function latestCheckIn(userId: string): Promise<{ date: IsoDate; kg: number } | null> {
  const { data, error } = await adminClient()
    .from("weigh_ins")
    .select("measured_on, weight_kg")
    .eq("user_id", userId)
    .eq("is_demo", false)
    .order("measured_on", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`weigh_ins read failed: ${error.code}`);
  return data ? { date: data.measured_on, kg: Number(data.weight_kg) } : null;
}

/** All of the user's real check-ins, oldest first (Progress: the chart's dots and the Weigh-ins list). */
export async function listCheckIns(userId: string): Promise<{ date: IsoDate; kg: number }[]> {
  const { data, error } = await adminClient()
    .from("weigh_ins")
    .select("measured_on, weight_kg")
    .eq("user_id", userId)
    .eq("is_demo", false)
    .order("measured_on", { ascending: true });
  if (error) throw new Error(`weigh_ins read failed: ${error.code}`);
  return data.map((w) => ({ date: w.measured_on, kg: Number(w.weight_kg) }));
}

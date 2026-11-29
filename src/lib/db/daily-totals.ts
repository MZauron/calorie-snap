// The daily_totals view (CS-08, CS-10). Server only; every query is scoped to the user it is given.
import "server-only";
import type { IsoDate } from "@/lib/rules/types";
import { adminClient } from "./admin";

/** Real days with at least one meal, from `since` on, oldest first: what the estimated weight counts (Q13). */
export async function loggedDays(userId: string, since: IsoDate): Promise<{ date: IsoDate; eaten: number }[]> {
  const { data, error } = await adminClient()
    .from("daily_totals")
    .select("local_date, kcal, meals")
    .eq("user_id", userId)
    .eq("is_demo", false)
    .gte("local_date", since)
    .order("local_date", { ascending: true });
  if (error) throw new Error(`daily_totals read failed: ${error.code}`);
  return data.filter((d) => (d.meals ?? 0) > 0 && d.local_date).map((d) => ({ date: d.local_date!, eaten: d.kcal ?? 0 }));
}

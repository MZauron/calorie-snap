// The daily_totals view (CS-08, CS-10). Server only; every query is scoped to the user it is given.
import "server-only";
import type { IsoDate } from "@/lib/rules/types";
import { adminClient } from "./admin";

/** Days with at least one meal (real, or the example's), from `since` on, oldest first: what the estimated weight counts (Q13). */
export async function loggedDays(userId: string, since: IsoDate, demo = false): Promise<{ date: IsoDate; eaten: number }[]> {
  const { data, error } = await adminClient()
    .from("daily_totals")
    .select("local_date, kcal, meals")
    .eq("user_id", userId)
    .eq("is_demo", demo)
    .gte("local_date", since)
    .order("local_date", { ascending: true });
  if (error) throw new Error(`daily_totals read failed: ${error.code}`);
  return data.filter((d) => (d.meals ?? 0) > 0 && d.local_date).map((d) => ({ date: d.local_date!, eaten: d.kcal ?? 0 }));
}

/** How many days have at least one real meal, counting no further than `atMost` (T21's tip only needs to know "3 or more"). */
export async function countLoggedDays(userId: string, atMost: number): Promise<number> {
  const { data, error } = await adminClient()
    .from("daily_totals")
    .select("local_date")
    .eq("user_id", userId)
    .eq("is_demo", false)
    .gt("meals", 0)
    .limit(atMost);
  if (error) throw new Error(`daily_totals count failed: ${error.code}`);
  return data.length;
}

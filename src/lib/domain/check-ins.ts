// Check-ins on Progress (T15; CS-11, CS-13): save one, list them with their changes, and say when the last one was.
import { roundKg } from "@/lib/rules/config";
import { checkInDue, type Anchor } from "@/lib/rules/numbers";
import { checkWeighIn } from "@/lib/rules/profile";
import { daysBetween } from "@/lib/rules/time";
import { refuse, type Decision, type IsoDate } from "@/lib/rules/types";

export type CheckInStore = { upsertCheckIn(userId: string, date: IsoDate, kg: number): Promise<void> };

/** Saves today's weight (a second one today replaces the first). Typed text, so "83,1" works; to 0.1 kg. */
export async function recordCheckIn(store: CheckInStore, userId: string, raw: string, today: IsoDate): Promise<Decision> {
  const text = raw.trim().replace(",", ".");
  const kg = text === "" ? Number.NaN : roundKg(Number(text));
  const decision = Number.isFinite(kg) ? checkWeighIn(kg) : refuse({ code: "OUT_OF_RANGE", field: "weightKg" });
  if (decision.ok) await store.upsertCheckIn(userId, today, kg);
  return decision;
}

export type WeighInRow = { date: IsoDate; kg: number; change: number | null; isStart: boolean };

/** The Weigh-ins list, newest first: each with its change from the one before; the start weight marked "Start". */
export function weighInRows(start: Anchor, checkIns: Anchor[]): WeighInRow[] {
  const all = [...checkIns.filter((c) => c.date >= start.date)].sort((a, b) => a.date.localeCompare(b.date));
  if (!all.some((c) => c.date === start.date)) all.unshift(start);
  return all
    .map((c, i) => ({ date: c.date, kg: c.kg, change: i === 0 ? null : roundKg(c.kg - all[i - 1]!.kg), isStart: c.date === start.date }))
    .reverse();
}

/** The check-in card's first line: when the last weigh-in was (the start counts), and whether it asks for one (CS-13). */
export function lastWeighIn(start: Anchor, checkIns: Anchor[], today: IsoDate): { date: IsoDate; days: number; due: boolean } {
  const last = [start, ...checkIns].filter((c) => c.date <= today).sort((a, b) => a.date.localeCompare(b.date)).at(-1)!;
  return { date: last.date, days: daysBetween(last.date, today), due: checkInDue(last.date, today) };
}


/** Q19: which encouragement line shows first today (they rotate with ↻ from there). */
export const lineOfTheDay = (today: IsoDate, count: number) => ((daysBetween("2026-01-01", today) % count) + count) % count;

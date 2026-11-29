// From MZauron/playdate src/lib/auth/code-log.ts @ eeb9dd8 (keyed by email instead of phone).
// When a code was last sent to each email address, in this process's memory (the app is ONE Railway service; a restart forgets it, which only
// lets someone through). Feeds `decideLoginCode` (login-code-limit.ts): Supabase only enforces a 60 s resend and a project-wide hourly cap.
const HOUR_MS = 60 * 60 * 1000;

export type CodeLog = {
  sentAt(email: string, nowMs: number): number[];
  record(email: string, nowMs: number): void;
};

export function createCodeLog(maxKeys = 5_000): CodeLog {
  const log = new Map<string, number[]>();
  return {
    sentAt(key, nowMs) {
      return (log.get(key) ?? []).filter((t) => nowMs - t < HOUR_MS);
    },
    record(key, nowMs) {
      const recent = (log.get(key) ?? []).filter((t) => nowMs - t < HOUR_MS);
      recent.push(nowMs);
      log.delete(key);
      log.set(key, recent);
      while (log.size > maxKeys) log.delete(log.keys().next().value as string);
    },
  };
}

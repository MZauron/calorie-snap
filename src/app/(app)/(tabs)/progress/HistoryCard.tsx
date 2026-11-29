import Link from "next/link";
import { Card } from "@/components/Card";
import type { HistoryRow } from "@/lib/domain/history";
import { enCA } from "@/lib/i18n/en-CA";

const t = enCA.progress;
const f = enCA.format;

/** Daily history (CS-12): a row a day with what was eaten, its status in words (orange for Over and Too low, never red), its deficit. */
export function HistoryCard({ rows, streak, limit, dayHref }: { rows: HistoryRow[]; streak: number; limit: number; dayHref: (date: string) => string }) {
  const max = Math.max(limit * 1.25, ...rows.map((r) => r.eaten ?? 0));
  return (
    <Card className="flex flex-col gap-2" data-testid="history">
      <div className="flex flex-col items-start gap-2">
        <h2 className="font-title text-xl font-bold">{t.history}</h2>
        {/* CS-20: the streak counts Under days only, so a Too low day is never praised. */}
        {streak > 0 ? <p className="rounded-chip bg-primary-tint px-3 py-1 text-label font-semibold text-primary">{t.streak(streak)}</p> : null}
      </div>
      <ul>
        {rows.map((row) => {
          const status = t.statusLabel[row.status];
          return (
            <li key={row.date} className="border-b border-line last:border-0">
              <Link
                href={dayHref(row.date)}
                aria-label={t.rowLabel(f.dayTitle(row.date), row.eaten, status, row.deficit)}
                className="grid min-h-touch grid-cols-[6.5rem_1fr_4.25rem_3.25rem_0.75rem] items-center gap-2 py-2 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span className="whitespace-nowrap text-[15px]">{f.shortDay(row.date)}</span>
                <span className="flex items-center gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-page">
                    <span
                      className={`block h-full rounded-full ${row.status === "over" || row.status === "too_low" ? "bg-over" : "bg-primary"}`}
                      style={{ width: `${Math.round(((row.eaten ?? 0) / max) * 100)}%` }}
                    />
                  </span>
                  <span className="w-12 text-right text-label">{row.eaten === null ? "" : f.number(row.eaten)}</span>
                </span>
                <span className={`text-label font-semibold ${row.status === "over" || row.status === "too_low" ? "text-over-text" : row.status === "under" ? "text-primary" : "text-muted"}`}>
                  {status}
                </span>
                <span className="text-right text-label text-muted">{row.deficit === null ? "" : t.chipValue(row.deficit)}</span>
                <span aria-hidden="true" className="text-muted">
                  ›
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="text-label text-muted">{t.tapHint}</p>
    </Card>
  );
}

import { Card } from "@/components/Card";
import type { WeekView } from "@/lib/domain/week-view";
import { enCA } from "@/lib/i18n/en-CA";
import { weekday } from "@/lib/rules/time";

const t = enCA.progress;
const W = 335;
const H = 150;
const TOP = 10;
const BOTTOM = 22;

/** Calories this week (CS-12): a bar a day, green under the limit, orange over (never red), the limit dashed, the average. */
export function WeekBars({ week }: { week: WeekView }) {
  const max = Math.max(week.limit * 1.25, ...week.bars.map((b) => b.eaten));
  const inner = H - TOP - BOTTOM;
  const y = (kcal: number) => TOP + inner - (kcal / max) * inner;
  const slot = W / week.bars.length;
  const barWidth = slot * 0.56;
  return (
    <Card className="flex flex-col gap-3" data-testid="week-card">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-title text-xl font-bold">{t.week}</h2>
        {week.average !== null ? <p className="text-[15px] text-muted">{t.average(week.average)}</p> : null}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-hidden="true">
        {week.bars.map((bar, i) => {
          const x = i * slot + (slot - barWidth) / 2;
          const top = bar.colour === "none" ? y(0) - 3 : y(bar.eaten);
          return (
            <g key={bar.date}>
              <rect
                x={x}
                y={top}
                width={barWidth}
                height={y(0) - top}
                rx={4}
                data-colour={bar.colour}
                className={bar.colour === "over" ? "fill-over" : bar.colour === "under" ? "fill-primary" : "fill-line"}
              />
              <text x={x + barWidth / 2} y={H - 6} textAnchor="middle" className="fill-muted text-[11px]">
                {t.weekdayLetters[weekday(bar.date)]}
              </text>
            </g>
          );
        })}
        <line x1={0} x2={W} y1={y(week.limit)} y2={y(week.limit)} className="stroke-ink" strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="5 4" />
      </svg>
      <ul className="sr-only">
        {week.bars.map((bar) => (
          <li key={bar.date}>{t.barLabel(t.weekdays[weekday(bar.date)]!, bar.colour === "none" ? null : bar.eaten)}</li>
        ))}
      </ul>
      <ul aria-hidden="true" className="flex flex-wrap gap-x-4 gap-y-1 text-label text-muted">
        <li className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-primary" />
          {t.legendUnder}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-over" />
          {t.legendOver}
        </li>
        <li className="flex items-center gap-1.5">
          <svg width="16" height="4">
            <line x1="0" x2="16" y1="2" y2="2" className="stroke-ink" strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="3 2" />
          </svg>
          {t.legendLimit} ({week.limit})
        </li>
      </ul>
    </Card>
  );
}

import { Card } from "@/components/Card";
import type { WeekView } from "@/lib/domain/week-view";
import { enCA } from "@/lib/i18n/en-CA";

const t = enCA.progress;
const f = enCA.format;

/** The Calorie deficit card (CS-10; Q13): the last full days, their total and its kilos, a chip for each of the last 7 days. */
export function DeficitCard({ week, burn, deficit, pace }: { week: WeekView; burn: number; deficit: number; pace: number }) {
  return (
    <Card className="flex flex-col gap-4" data-testid="deficit-card">
      <div>
        <h2 className="font-title text-xl font-bold">{t.deficit}</h2>
        <p className="text-[15px] text-muted">{t.vsMaintenance(String(burn))}</p>
      </div>
      {week.full.count === 0 ? (
        <p className="text-muted">{t.noFullDays}</p>
      ) : (
        <div className="flex flex-col gap-1">
          <p className="text-label font-semibold text-muted">{t.lastFullDays(week.full.count)}</p>
          <p className="font-title text-2xl font-bold">{t.totalDeficit(f.number(week.full.totalDeficit))}</p>
          <p className="text-[15px] text-muted">{t.equals(week.full.kg.toFixed(2))}</p>
        </div>
      )}
      <ul className="grid grid-cols-7 gap-1">
        {week.chips.map((chip) => {
          const day = t.weekdays[chip.weekday]!;
          const label = chip.kind === "day" ? t.chipLabel.day(day, chip.deficit) : chip.kind === "today" ? t.chipLabel.today(chip.endsNear) : t.chipLabel.notLogged(day);
          const value = chip.kind === "day" ? t.chipValue(chip.deficit) : chip.kind === "today" ? t.chipValue(chip.endsNear) : "—";
          return (
            <li
              key={chip.date}
              aria-label={label}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-0.5 py-2 text-center ${chip.kind === "today" ? "border border-dashed border-muted" : chip.kind === "day" ? "bg-primary-tint" : "bg-page"}`}
            >
              <span aria-hidden="true" className={`text-[11px] font-semibold leading-tight ${chip.kind === "day" ? "text-primary" : "text-muted"}`}>
                {value}
              </span>
              <span aria-hidden="true" className="text-[11px] text-muted">
                {t.weekdayLetters[chip.weekday]}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-[15px] text-muted">{t.limitLine(week.limit, deficit, pace.toFixed(2))}</p>
    </Card>
  );
}

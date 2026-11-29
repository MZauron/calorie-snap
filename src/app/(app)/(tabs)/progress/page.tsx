import { ButtonLink } from "@/components/Button";
import { Card } from "@/components/Card";
import { Tile } from "@/components/Tile";
import { requireUser } from "@/lib/auth/require-user";
import { loggedDays } from "@/lib/db/daily-totals";
import { getFullProfile, getProfile } from "@/lib/db/profiles";
import { listCheckIns } from "@/lib/db/weigh-ins";
import { profileFieldsFrom } from "@/lib/domain/profile-view";
import { computeProgress } from "@/lib/domain/progress-view";
import { enCA } from "@/lib/i18n/en-CA";
import { DEFAULT_TIMEZONE } from "@/lib/rules/config";
import { localDate } from "@/lib/rules/time";
import { lastWeighIn, lineOfTheDay, weighInRows } from "@/lib/domain/check-ins";
import { dayStatus } from "@/lib/rules/days";
import { bmi } from "@/lib/rules/tone";
import { BmiScale } from "./BmiScale";
import { CheckInForm } from "./CheckInForm";
import { Encouragement } from "./Encouragement";
import { computeWeek } from "@/lib/domain/week-view";
import { historyRows } from "@/lib/domain/history";
import { DeficitCard } from "./DeficitCard";
import { HistoryCard } from "./HistoryCard";
import { WeekBars } from "./WeekBars";
import { WeightChart } from "./WeightChart";

const t = enCA.progress;
const f = enCA.format;

// Progress (DESIGN.md "Screens"; CS-11, 13, 20). T14: tiles, Weight, Projection. T15: Check-in, Plan vs you, encouragement, BMI,
// Weigh-ins. T16: Calorie deficit and Calories this week. T17: Daily history (each day opens /progress/day/[date]).
export default async function ProgressPage() {
  const user = await requireUser();
  const [stored, profile, checkIns] = await Promise.all([getFullProfile(user.id), getProfile(user.id), listCheckIns(user.id)]);
  const today = localDate(new Date(), profile?.timezone ?? DEFAULT_TIMEZONE);
  const days = stored?.startDate ? await loggedDays(user.id, stored.startDate) : [];
  const v = computeProgress(profileFieldsFrom(stored, today), { today, startDate: stored?.startDate ?? null, checkIns, days });
  const last = v.state === "ready" ? lastWeighIn(v.start, checkIns, today) : null;
  const rows = v.state === "ready" ? weighInRows(v.start, checkIns) : [];
  const week = v.state === "ready" ? computeWeek({ burn: v.numbers.burn, limit: v.numbers.limit, days, today }) : null;
  const history = v.state === "ready" ? historyRows({ numbers: v.numbers, days, startDate: v.start.date, today }) : null;
  const lastDay = days.filter((d) => d.date < today).at(-1);
  const lastDayTooLow =
    v.state === "ready" && !!lastDay && dayStatus({ date: lastDay.date, eaten: lastDay.eaten, meals: 1 }, { limit: v.numbers.limit, minimum: v.numbers.minimum, today }) === "too_low";

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="font-title text-title font-bold leading-tight tracking-tight">{t.title}</h1>
        <p className="text-muted">{t.intro}</p>
      </div>

      {v.state === "incomplete" ? (
        <Card className="flex flex-col gap-3">
          <p className="text-muted">{t.incomplete}</p>
          <ButtonLink href="/profile" variant="main" fullWidth>
            {t.goToProfile}
          </ButtonLink>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2" data-testid="weight-tiles">
            <Tile label={t.start} value={f.kg(v.start.kg)} className="bg-card" />
            <Tile label={t.now} value={f.kg(v.estimatedKg)} tone="protein" className="bg-card" />
            <Tile label={t.goal} value={f.kg(v.goalKg)} tone="primary" className="bg-card" />
          </div>

          <Card className="flex flex-col gap-4" data-testid="weight-card">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-title text-xl font-bold">{t.weight}</h2>
              <p className="text-[15px] text-muted">{t.soFar(v.lostKg)}</p>
            </div>
            {v.enoughData ? (
              <WeightChart
                start={v.start}
                goalKg={v.goalKg}
                planEnd={v.planEnd}
                today={today}
                series={v.series}
                checkIns={v.checkIns}
                keepGoingTo={v.projection.reached ? null : v.projection.date}
              />
            ) : (
              <p className="text-muted">{t.fewDays(v.loggedDays)}</p>
            )}
            <div className="grid grid-cols-3 gap-2">
              <Tile label={t.projectedToday} value={f.kg(v.planToday)} />
              <Tile label={t.youToday} value={f.kg(v.estimatedKg)} tone="protein" />
              <Tile label={t.difference} value={t.status[v.difference.status]} tone="primary" />
            </div>
            <div className="flex flex-col gap-1.5">
              <div
                role="progressbar"
                aria-label={t.way(v.progress.percent, f.kg(v.progress.toGoKg))}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={v.progress.percent}
                className="h-2 overflow-hidden rounded-full bg-page"
              >
                <div className="h-full rounded-full bg-primary" style={{ width: `${v.progress.percent}%` }} />
              </div>
              <p className="text-[15px] text-muted">{t.way(v.progress.percent, f.kg(v.progress.toGoKg))}</p>
            </div>
          </Card>

          <Card className="flex flex-col gap-2 bg-primary-tint" data-testid="projection-card">
            <h2 className="font-title text-xl font-bold text-primary">{t.projection}</h2>
            {v.projection.reached ? (
              <p>{t.reached}</p>
            ) : (
              <p>{t.projectionLine(v.numbers.limit, f.kg(v.goalKg), f.monthDayYear(v.projection.date), v.numbers.effectivePace.toFixed(2))}</p>
            )}
            {v.averageDeficit !== null && v.enoughData ? <p className="text-muted">{t.averageLine(v.averageDeficit)}</p> : null}
          </Card>

          <Card className="flex flex-col gap-3" data-testid="check-in-card">
            <h2 className="font-title text-xl font-bold">{t.checkIn}</h2>
            <p className="text-muted">{last ? t.lastWeighIn(t.ago(last.days), f.monthDay(last.date), last.due) : null}</p>
            <CheckInForm />
          </Card>

          <Card className="flex flex-col gap-1" data-testid="plan-vs-you">
            <h2 className="font-title text-xl font-bold">{t.planVsYou}</h2>
            <p>{t.planVsYouLine[v.difference.status]}</p>
          </Card>

          {/* CS-20: no encouragement after a Too low day. */}
          {lastDayTooLow ? null : <Encouragement first={lineOfTheDay(today, t.encouragement.length)} />}

          {stored?.heightCm ? (
            <Card>
              <BmiScale {...bmi(v.estimatedKg, stored.heightCm)} />
            </Card>
          ) : null}

          <DeficitCard week={week!} burn={v.numbers.burn} deficit={v.numbers.deficit} pace={v.numbers.effectivePace} />
          <WeekBars week={week!} />
          <HistoryCard rows={history!.rows} streak={history!.streak} limit={v.numbers.limit} />

          <Card className="flex flex-col gap-2" data-testid="weigh-ins">
            <h2 className="font-title text-xl font-bold">{t.weighIns(rows.length)}</h2>
            <ul>
              {rows.map((row) => (
                <li key={row.date} className="grid min-h-touch grid-cols-[1fr_5.5rem_5.5rem] items-center gap-3 border-b border-line py-2 last:border-0">
                  <span>{f.monthDayYear(row.date)}</span>
                  <span className="text-right font-semibold">{f.kg(row.kg)}</span>
                  <span className="text-right text-label text-muted">{row.isStart ? t.startLabel : row.change === null ? "" : t.change(row.change)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </>
  );
}

// The weight chart's geometry (T14): plain SVG, no chart library. Pure: dates and kilos in, path data and positions out, so a
// test can pin the exact shapes.
import { daysBetween } from "@/lib/rules/time";
import type { Anchor } from "@/lib/rules/numbers";
import type { IsoDate } from "@/lib/rules/types";

export const CHART = { width: 335, height: 200, left: 36, right: 8, top: 10, bottom: 24 } as const;

export type ChartInput = {
  start: Anchor;
  goalKg: number;
  planEnd: IsoDate;
  today: IsoDate;
  series: Anchor[];
  checkIns: Anchor[];
  /** "If you keep going": from today's estimate to the goal on this day. */
  keepGoingTo: IsoDate | null;
};

export type ChartGeometry = {
  plan: string;
  you: string;
  youArea: string;
  keepGoing: string | null;
  goalY: number;
  startY: number;
  todayX: number;
  dots: { x: number; y: number; date: IsoDate; kg: number }[];
  firstDate: IsoDate;
  lastDate: IsoDate;
  yLabels: { y: number; kg: number }[];
};

const r1 = (n: number) => Math.round(n * 10) / 10;

export function chartGeometry(input: ChartInput): ChartGeometry {
  const firstDate = input.start.date;
  const lastDate = [input.planEnd, input.today, input.keepGoingTo ?? input.today].sort().at(-1)!;
  const span = Math.max(1, daysBetween(firstDate, lastDate));
  const kilos = [input.start.kg, input.goalKg, ...input.series.map((p) => p.kg), ...input.checkIns.map((c) => c.kg)];
  const top = Math.ceil(Math.max(...kilos) + 0.5);
  const bottom = Math.floor(Math.min(...kilos) - 0.5);
  const innerW = CHART.width - CHART.left - CHART.right;
  const innerH = CHART.height - CHART.top - CHART.bottom;
  const x = (date: IsoDate) => r1(CHART.left + (daysBetween(firstDate, date) / span) * innerW);
  const y = (kg: number) => r1(CHART.top + ((top - kg) / Math.max(1, top - bottom)) * innerH);
  const line = (points: Anchor[]) => points.map((p, i) => `${i ? "L" : "M"}${x(p.date)} ${y(p.kg)}`).join(" ");

  const you = line(input.series);
  const last = input.series.at(-1)!;
  const baseline = r1(CHART.height - CHART.bottom);
  return {
    plan: line([input.start, { date: input.planEnd, kg: input.goalKg }]),
    you,
    youArea: `${you} L${x(last.date)} ${baseline} L${x(input.series[0]!.date)} ${baseline} Z`,
    keepGoing: input.keepGoingTo && input.keepGoingTo > input.today ? line([last, { date: input.keepGoingTo, kg: input.goalKg }]) : null,
    goalY: y(input.goalKg),
    startY: y(input.start.kg),
    todayX: x(input.today),
    dots: input.checkIns.map((c) => ({ x: x(c.date), y: y(c.kg), date: c.date, kg: c.kg })),
    firstDate,
    lastDate,
    yLabels: [top, bottom].map((kg) => ({ y: y(kg), kg })),
  };
}

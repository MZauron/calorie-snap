import { chartGeometry, CHART, type ChartInput } from "@/lib/domain/progress-chart";
import { enCA } from "@/lib/i18n/en-CA";

const t = enCA.progress;
const f = enCA.format;

/**
 * The weight chart (T14; DESIGN.md "Progress"): Plan dashed green, You solid blue with shading, check-in dots in orange,
 * "If you keep going" dotted, the Goal line, the Today marker, a legend. The SVG is decoration for sight; the caption says
 * the same in words for screen readers.
 */
export function WeightChart(props: ChartInput) {
  const g = chartGeometry(props);
  const now = props.series.at(-1)!;
  const summary = t.chartSummary(
    f.monthDayYear(g.firstDate),
    f.monthDayYear(g.lastDate),
    f.kg(props.start.kg),
    f.kg(props.goalKg),
    f.kg(now.kg),
    props.checkIns.map((c) => `${f.monthDay(c.date)} ${f.kg(c.kg)}`).join(", "),
    g.keepGoing && props.keepGoingTo ? f.monthDayYear(props.keepGoingTo) : null,
  );
  const baseline = CHART.height - CHART.bottom;
  return (
    <figure className="flex flex-col gap-3">
      <svg viewBox={`0 0 ${CHART.width} ${CHART.height}`} className="w-full" aria-hidden="true" data-testid="weight-chart">
        {g.yLabels.map((l) => (
          <g key={l.kg}>
            <line x1={CHART.left} x2={CHART.width - CHART.right} y1={l.y} y2={l.y} className="stroke-line" strokeWidth={1} />
            <text x={CHART.left - 6} y={l.y + 4} textAnchor="end" className="fill-muted text-[10px]">
              {l.kg}
            </text>
          </g>
        ))}
        <line x1={CHART.left} x2={CHART.width - CHART.right} y1={g.goalY} y2={g.goalY} className="stroke-primary" strokeWidth={1} strokeOpacity={0.5} />
        <text x={CHART.left + 4} y={g.goalY - 4} className="fill-primary text-[10px] font-semibold">
          {t.goalLine(f.kg(props.goalKg))}
        </text>
        <path d={g.youArea} className="fill-protein" fillOpacity={0.08} />
        <path d={g.plan} fill="none" className="stroke-primary" strokeWidth={2} strokeDasharray="6 5" data-testid="plan-line" />
        <path d={g.you} fill="none" className="stroke-protein" strokeWidth={2.5} strokeLinejoin="round" data-testid="you-line" />
        {g.keepGoing ? <path d={g.keepGoing} fill="none" className="stroke-protein" strokeWidth={2} strokeDasharray="1 5" strokeLinecap="round" /> : null}
        <line x1={g.todayX} x2={g.todayX} y1={CHART.top} y2={baseline} className="stroke-muted" strokeWidth={1} strokeDasharray="2 3" />
        <text x={g.todayX} y={CHART.top + 8} textAnchor="middle" className="fill-muted text-[10px] font-semibold">
          {t.today}
        </text>
        {g.dots.map((d) => (
          <circle key={d.date} cx={d.x} cy={d.y} r={4} className="fill-over stroke-card" strokeWidth={1.5} />
        ))}
        <text x={CHART.left} y={CHART.height - 6} className="fill-muted text-[10px]">
          {f.monthDay(g.firstDate)}
        </text>
        <text x={CHART.width - CHART.right} y={CHART.height - 6} textAnchor="end" className="fill-muted text-[10px]">
          {f.monthDay(g.lastDate)}
        </text>
      </svg>
      <figcaption className="sr-only">{summary}</figcaption>
      <ul aria-hidden="true" className="flex flex-wrap gap-x-4 gap-y-1 text-label text-muted">
        <li className="flex items-center gap-1.5">
          <svg width="18" height="6">
            <line x1="0" x2="18" y1="3" y2="3" className="stroke-primary" strokeWidth={2} strokeDasharray="4 3" />
          </svg>
          {t.legendPlan}
        </li>
        <li className="flex items-center gap-1.5">
          <svg width="18" height="6">
            <line x1="0" x2="18" y1="3" y2="3" className="stroke-protein" strokeWidth={2.5} />
          </svg>
          {t.legendYou}
        </li>
        <li className="flex items-center gap-1.5">
          <svg width="10" height="10">
            <circle cx="5" cy="5" r="4" className="fill-over" />
          </svg>
          {t.legendCheckIn}
        </li>
        <li className="flex items-center gap-1.5">
          <svg width="18" height="6">
            <line x1="1" x2="18" y1="3" y2="3" className="stroke-protein" strokeWidth={2} strokeDasharray="1 4" strokeLinecap="round" />
          </svg>
          {t.legendKeepGoing}
        </li>
      </ul>
    </figure>
  );
}

import { enCA } from "@/lib/i18n/en-CA";
import { BMI_RANGES } from "@/lib/rules/config";
import type { BmiRange } from "@/lib/rules/tone";

const t = enCA.progress;
const LOW = 15;
const HIGH = 40;
const COLOURS: Record<BmiRange, string> = { underweight: "bg-sample", healthy: "bg-primary-tint", overweight: "bg-over-tint", obesity: "bg-[#F6D2BE]" };

/** BMI (est.) on a scale of its ranges (CS-20): the value and the range's name, no advice attached. */
export function BmiScale({ value, range }: { value: number; range: BmiRange }) {
  const at = (bmi: number) => ((Math.min(HIGH, Math.max(LOW, bmi)) - LOW) / (HIGH - LOW)) * 100;
  const segments = BMI_RANGES.map((r, i) => {
    const from = i === 0 ? LOW : BMI_RANGES[i - 1]!.below;
    return { range: r.range, width: at(Math.min(HIGH, r.below)) - at(from) };
  });
  return (
    <div className="flex flex-col gap-3" data-testid="bmi">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-title text-xl font-bold">{t.bmi}</h2>
        <p className="font-title text-2xl font-bold">{value.toFixed(1)}</p>
      </div>
      <div role="img" aria-label={t.bmiScale(value.toFixed(1), t.bmiRange[range])} className="relative h-3">
        <div className="flex h-full overflow-hidden rounded-full">
          {segments.map((seg) => (
            <div key={seg.range} className={COLOURS[seg.range]} style={{ width: `${seg.width}%` }} />
          ))}
        </div>
        <div aria-hidden="true" className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-ink" style={{ left: `${at(value)}%` }} />
      </div>
      <p className="text-[15px] text-muted">{t.bmiRange[range]}</p>
    </div>
  );
}

import { cx } from "./cx";

const SIZE = 200;
const STROKE = 16;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * The ring on Today (CS-08): fills green as the day's calories are eaten; over the limit it is full and amber (never red, CS-20).
 * `label` is what a screen reader hears ("1030 kcal left"); `children` sit in the middle.
 */
export function Ring({ eaten, limit, label, children }: { eaten: number; limit: number; label: string; children?: React.ReactNode }) {
  const over = eaten > limit;
  const fraction = limit > 0 ? Math.min(1, Math.max(0, eaten / limit)) : 0;
  return (
    <div role="img" aria-label={label} className="relative mx-auto aspect-square w-full max-w-[200px]">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full -rotate-90" aria-hidden="true">
        <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" strokeWidth={STROKE} className="stroke-primary-tint" />
        <circle
          data-testid="ring-progress"
          data-over={over}
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={over ? 0 : CIRCUMFERENCE * (1 - fraction)}
          className={cx(over ? "stroke-over" : "stroke-primary")}
        />
      </svg>
      <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}

import { cx } from "./cx";

export type Macro = "protein" | "carbs" | "fat";

const colour: Record<Macro, { bar: string; text: string }> = {
  protein: { bar: "bg-protein", text: "text-protein" },
  carbs: { bar: "bg-carbs", text: "text-carbs" },
  fat: { bar: "bg-fat", text: "text-fat" },
};

/** One macro on Today: its name, "71 / 135 g · 64 g to go" (`detail`, from the rules and en-CA) and a bar in its colour. */
export function MacroBar({ macro, name, eaten, target, detail }: { macro: Macro; name: string; eaten: number; target: number; detail: string }) {
  const percent = target > 0 ? Math.round(Math.min(1, Math.max(0, eaten / target)) * 100) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-[15px]">
        <span className={cx("font-semibold", colour[macro].text)}>{name}</span>
        <span className="text-muted">{detail}</span>
      </div>
      <div
        role="progressbar"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={target}
        aria-valuenow={Math.min(eaten, target)}
        aria-valuetext={detail}
        className="h-2 overflow-hidden rounded-full bg-page"
      >
        <div className={cx("h-full rounded-full", colour[macro].bar)} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

import { cx } from "./cx";

export type TileTone = "plain" | "protein" | "primary" | "carbs" | "fat";

const tones: Record<TileTone, string> = {
  plain: "text-ink",
  protein: "text-protein",
  primary: "text-primary",
  carbs: "text-carbs",
  fat: "text-fat",
};

/** A small number tile ("To lose 10.0 kg", "Now (est.) 81.8 kg", the estimate's Protein / Carbs / Fat). */
export function Tile({ label, value, tone = "plain", className }: { label: string; value: string; tone?: TileTone; className?: string }) {
  return (
    <div className={cx("flex min-w-0 flex-col gap-1 rounded-button bg-page p-3", className)}>
      <span className="text-label font-semibold text-muted">{label}</span>
      <span className={cx("whitespace-nowrap font-title text-xl font-bold leading-tight", tones[tone])}>{value}</span>
    </div>
  );
}

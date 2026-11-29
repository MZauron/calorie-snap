import { enCA } from "@/lib/i18n/en-CA";
import { cx } from "./cx";

/** Tile colours for the initial: picked from the name, so the same meal always gets the same colour. */
const TILE_COLOURS = [
  "bg-primary-tint text-primary",
  "bg-sample text-sample-text",
  "bg-over-tint text-over-text",
  "bg-[#E1E9FB] text-protein",
  "bg-[#F1E6FB] text-fat",
] as const;

export function tileColour(name: string): (typeof TILE_COLOURS)[number] {
  let hash = 0;
  for (const char of name.trim().toLowerCase()) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return TILE_COLOURS[hash % TILE_COLOURS.length]!;
}

/** A line of a list (Food log, recent meals, What you ate): an initial tile, two lines of text, a value, and an optional ×. */
export function Row({
  title,
  detail,
  value,
  onRemove,
  removeLabel,
}: {
  title: string;
  detail?: string;
  value?: string;
  onRemove?: () => void;
  /** What a screen reader hears for ×; defaults to "Remove {title}". */
  removeLabel?: string;
}) {
  const initial = (title.trim()[0] ?? "?").toUpperCase();
  return (
    <div className="flex min-h-touch items-center gap-3 py-2">
      <span aria-hidden="true" className={cx("flex size-10 shrink-0 items-center justify-center rounded-xl font-title text-lg font-bold", tileColour(title))}>
        {initial}
      </span>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 font-semibold leading-snug">{title}</p>
        {detail ? <p className="text-label text-muted">{detail}</p> : null}
      </div>
      {value ? <span className="shrink-0 font-semibold">{value}</span> : null}
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel ?? enCA.chip.remove(title)}
          className="-mr-2 flex size-touch shrink-0 items-center justify-center rounded-full text-xl text-muted focus-visible:outline-2 focus-visible:outline-primary"
        >
          <span aria-hidden="true">×</span>
        </button>
      ) : null}
    </div>
  );
}

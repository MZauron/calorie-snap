import { enCA } from "@/lib/i18n/en-CA";
import { cx } from "./cx";

export type ChipVariant = "add" | "selected" | "dashed";

const variants: Record<ChipVariant, string> = {
  // "+ Chicken": a suggestion to add.
  add: "border border-line bg-card text-ink",
  // "Chicken ×": on the list; tapping removes it.
  selected: "bg-primary text-white",
  // "+ Cooking oil": an extra for the estimate.
  dashed: "border border-dashed border-muted bg-transparent text-ink",
};

/**
 * A pill (DESIGN.md "Components"): 44 px tall. `label` is the food or extra; the chip says what tapping does, to screen readers too
 * ("Add Chicken", "Remove Chicken"). For a chip that toggles instead (note chips), pass `pressed`.
 */
export function Chip({
  variant,
  label,
  pressed,
  className,
  type = "button",
  ...rest
}: { variant: ChipVariant; label: string; pressed?: boolean } & Omit<React.ComponentPropsWithoutRef<"button">, "children">) {
  const toggles = pressed !== undefined;
  const action = toggles ? undefined : variant === "selected" ? enCA.chip.remove(label) : enCA.chip.add(label);
  return (
    <button
      type={type}
      aria-label={action}
      aria-pressed={toggles ? pressed : undefined}
      className={cx(
        "inline-flex min-h-touch items-center gap-1.5 rounded-chip px-4 text-[15px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        toggles && pressed ? variants.selected : variants[variant],
        className,
      )}
      {...rest}
    >
      {!toggles && variant !== "selected" ? <span aria-hidden="true">+</span> : null}
      <span>{label}</span>
      {!toggles && variant === "selected" ? <span aria-hidden="true">×</span> : null}
    </button>
  );
}

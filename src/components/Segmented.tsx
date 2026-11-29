import { cx } from "./cx";

export type SegmentOption<T extends string> = { value: T; label: string; hint?: string };

/**
 * Segmented choices (sex, activity, pace, meal): real radio buttons, so they work in a form without script, with the arrow keys and
 * with a screen reader. Each option is at least 44 px tall.
 */
export function Segmented<T extends string>({
  name,
  legend,
  options,
  value,
  defaultValue,
  onChange,
  hideLegend = false,
}: {
  name: string;
  legend: string;
  options: readonly SegmentOption<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  hideLegend?: boolean;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className={cx("mb-2 text-label font-semibold text-muted", hideLegend && "sr-only")}>{legend}</legend>
      <div className="flex gap-1 rounded-button bg-page p-1 ring-1 ring-line">
        {options.map((option) => (
          <label key={option.value} className="relative flex-1">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === undefined ? undefined : value === option.value}
              defaultChecked={defaultValue === undefined ? undefined : defaultValue === option.value}
              onChange={onChange ? () => onChange(option.value) : undefined}
              className="peer sr-only"
            />
            <span className="flex min-h-touch cursor-pointer items-center justify-center rounded-[11px] px-2 text-center text-[15px] font-semibold text-muted peer-checked:bg-card peer-checked:text-primary peer-checked:ring-1 peer-checked:ring-primary peer-focus-visible:outline-2 peer-focus-visible:outline-primary">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

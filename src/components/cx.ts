// From MZauron/playdate src/components/cx.ts @ eeb9dd8
/** Joins class names, skipping the empty ones. */
export function cx(...names: (string | false | null | undefined)[]): string {
  return names.filter(Boolean).join(" ");
}

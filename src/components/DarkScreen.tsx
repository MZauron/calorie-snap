import { cx } from "./cx";

/**
 * The Scan screen's night-green page: light text, edge to edge, its own column. `data-dark-screen` darkens the page behind it too
 * (globals.css): from the Home Screen, that's what shows behind the clock.
 */
export function DarkScreen({ className, ...rest }: React.ComponentPropsWithoutRef<"main">) {
  return <main data-dark-screen className={cx("mx-auto flex min-h-dvh max-w-md flex-col gap-4 bg-night px-5 pb-10 pt-10 text-white", className)} {...rest} />;
}

import { cx } from "./cx";

/** The Scan screen's night-green page: light text, edge to edge, its own column. */
export function DarkScreen({ className, ...rest }: React.ComponentPropsWithoutRef<"main">) {
  return <main className={cx("mx-auto flex min-h-dvh max-w-md flex-col gap-4 bg-night px-5 pb-10 pt-6 text-white", className)} {...rest} />;
}

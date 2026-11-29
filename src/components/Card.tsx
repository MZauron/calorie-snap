import { cx } from "./cx";

/** White surface, 20 px corners, no shadow (DESIGN.md "Visual design"). `dark` is the night-green card ("Your daily numbers"). */
export function Card({ dark = false, className, ...rest }: { dark?: boolean } & React.ComponentPropsWithoutRef<"div">) {
  return <div className={cx("rounded-card p-5", dark ? "bg-night-card text-white" : "bg-card text-ink", className)} {...rest} />;
}

// From MZauron/playdate src/components/Button.tsx @ eeb9dd8 (Calorie Snap's variants and colours).
import Link from "next/link";
import { cx } from "./cx";

export type ButtonVariant = "main" | "secondary" | "dark";

// 52 px tall, 14 px corners. Green for the screen's main action; white with a hairline for the others; night green for
// Start fresh and Apply note.
const variants: Record<ButtonVariant, string> = {
  main: "bg-primary text-white",
  secondary: "border border-line bg-card text-ink",
  dark: "bg-night text-white",
};

const base =
  "inline-flex min-w-touch items-center justify-center gap-2 rounded-button px-5 text-body font-semibold disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

type Common = { variant?: ButtonVariant; fullWidth?: boolean; /** 44 px instead of 52: inside a row or a card. Never smaller. */ compact?: boolean };

const height = (compact?: boolean) => (compact ? "h-touch" : "h-button");

export function Button({ variant = "secondary", fullWidth, compact, className, type = "button", ...rest }: Common & React.ComponentProps<"button">) {
  return <button type={type} className={cx(base, height(compact), variants[variant], fullWidth && "w-full", className)} {...rest} />;
}

/** The same look for a link to another screen. */
export function ButtonLink({ variant = "secondary", fullWidth, compact, className, ...rest }: Common & React.ComponentProps<typeof Link>) {
  return <Link className={cx(base, height(compact), variants[variant], fullWidth && "w-full", className)} {...rest} />;
}

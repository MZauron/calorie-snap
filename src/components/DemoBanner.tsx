import Link from "next/link";
import { enCA } from "@/lib/i18n/en-CA";

/**
 * The lavender banner on every screen of the simulated example (CS-21). Signed in, Start fresh ends it (a server action passed
 * in); in /demo there's no account yet, so it offers to sign in.
 */
export function DemoBanner({ startFresh }: { startFresh?: () => Promise<void> }) {
  const t = enCA.demo;
  return (
    <div role="note" className="flex items-center justify-between gap-3 rounded-button bg-sample px-4 py-2 text-sample-text" data-testid="demo-banner">
      <p className="text-[15px] font-semibold">{t.banner}</p>
      {startFresh ? (
        <form action={startFresh}>
          <button type="submit" className="min-h-touch shrink-0 rounded-button bg-night px-3 text-label font-semibold text-white focus-visible:outline-2 focus-visible:outline-sample-text">
            {t.startFresh}
          </button>
        </form>
      ) : (
        <Link href="/sign-in" className="flex min-h-touch shrink-0 items-center rounded-button bg-night px-3 text-label font-semibold text-white focus-visible:outline-2 focus-visible:outline-sample-text">
          {t.signIn}
        </Link>
      )}
    </div>
  );
}

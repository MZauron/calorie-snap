import { BottomBar } from "@/components/BottomBar";
import { DemoBanner } from "@/components/DemoBanner";
import { requireUser } from "@/lib/auth/require-user";
import { getProfile } from "@/lib/db/profiles";
import { startFreshAction } from "../demo-actions";

// The main screens: a phone-width column with room for the bottom bar under it, and the lavender banner while the simulated
// example is showing (CS-21).
export default async function TabsLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const demo = !!(await getProfile(user.id))?.demoMode;
  return (
    <>
      <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-5 pb-[calc(9rem+env(safe-area-inset-bottom))] pt-10">
        {demo ? <DemoBanner startFresh={startFreshAction} /> : null}
        {children}
      </main>
      <BottomBar />
    </>
  );
}

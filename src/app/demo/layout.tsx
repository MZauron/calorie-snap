import { BottomBar } from "@/components/BottomBar";
import { DemoBanner } from "@/components/DemoBanner";

// /demo (CS-21, "Just looking?"): every screen from the simulated example, no account, nothing saved. Outside the staging
// curtain and the session (src/proxy.ts), and it never touches the database.
export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-5 pb-[calc(9rem+env(safe-area-inset-bottom))] pt-10">
        <DemoBanner />
        {children}
      </main>
      <BottomBar demo />
    </>
  );
}

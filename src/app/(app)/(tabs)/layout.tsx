import { BottomBar } from "@/components/BottomBar";

// The main screens: a phone-width column with room for the bottom bar under it.
export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-5 pb-36 pt-10">{children}</main>
      <BottomBar />
    </>
  );
}

import { requireUser } from "@/lib/auth/require-user";

// The signed-in screens. T06 adds the bottom bar. Each page and action still checks the user itself (a layout is not a guard).
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-5 pb-10 pt-10">{children}</main>;
}

import { requireUser } from "@/lib/auth/require-user";

// The signed-in screens. Each page and action still checks the user itself (a layout is not a guard).
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return children;
}

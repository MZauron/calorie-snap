// Guard for pages and actions of signed-in people (T05).
import "server-only";
import { redirect } from "next/navigation";
import { getCurrentUser, type CurrentUser } from "./supabase-server";

/** The signed-in user, or the sign-in page. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return user;
}

/**
 * For actions that change the person's data. While the simulated example is showing (CS-21) nothing is changed: the screens
 * offer no way to, and this refuses anything that tries, so real and example data never mix. Start fresh ends the example.
 */
export async function requireEditableUser(): Promise<CurrentUser> {
  const user = await requireUser();
  const { getProfile } = await import("@/lib/db/profiles");
  if ((await getProfile(user.id))?.demoMode) throw new Error("DEMO_MODE");
  return user;
}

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

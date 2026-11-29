"use server";
// Load simulated example / Start fresh (CS-21), from Profile and the lavender banner.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { clearDemo, loadDemo } from "@/lib/db/demo";
import { getProfile } from "@/lib/db/profiles";
import { demoExample } from "@/lib/demo/example";
import { DEFAULT_TIMEZONE } from "@/lib/rules/config";
import { localDate } from "@/lib/rules/time";

export async function loadExampleAction(): Promise<void> {
  const user = await requireUser();
  const zone = (await getProfile(user.id))?.timezone ?? DEFAULT_TIMEZONE;
  await loadDemo(user.id, demoExample(localDate(new Date(), zone)), zone);
  revalidatePath("/", "layout");
  redirect("/today");
}

/** Deletes only the example's rows (never a real one) and goes back to the person's own data. */
export async function startFreshAction(): Promise<void> {
  const user = await requireUser();
  await clearDemo(user.id);
  revalidatePath("/", "layout");
  redirect("/today");
}

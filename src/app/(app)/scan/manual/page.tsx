import { DarkScreen } from "@/components/DarkScreen";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { kcalLeftToday } from "../kcal-left";
import { ManualAdd } from "./ManualAdd";

// Add it manually (DESIGN.md "Screens"): search the built-in list, Popular foods, Quick add; a pick opens the review card.
export default async function ManualPage() {
  const user = await requireUser();
  const { left, zone, demo } = await kcalLeftToday(user.id);
  if (demo) redirect("/today");
  return (
    <DarkScreen>
      <ManualAdd kcalLeft={left} zone={zone} />
    </DarkScreen>
  );
}

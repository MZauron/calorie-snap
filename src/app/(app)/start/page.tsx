import { requireUser } from "@/lib/auth/require-user";
import { QUICK_FOODS, QUICK_FOODS_SHOWN } from "@/lib/catalog/quick-foods";
import { listFoods } from "@/lib/db/liked-foods";
import { getProfile } from "@/lib/db/profiles";
import { enCA } from "@/lib/i18n/en-CA";
import { quickChips } from "@/lib/rules/foods";
import { FoodListEditor } from "../FoodListEditor";
import { StartForm } from "./StartForm";

// Start (DESIGN.md "Screens"), shown once after the first sign-in: the food list (CS-18) and the eligibility line (CS-01).
export default async function StartPage() {
  const user = await requireUser();
  const [profile, foods] = await Promise.all([getProfile(user.id), listFoods(user.id)]);
  const suggestions = quickChips(QUICK_FOODS, foods.map((f) => f.name), QUICK_FOODS_SHOWN);
  return (
    <>
      <div aria-hidden="true" className="flex size-14 items-center justify-center rounded-2xl bg-primary text-white">
        <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
          <circle cx="12" cy="12.5" r="3.5" />
        </svg>
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.start.title}</h1>
        <p className="text-muted">{enCA.start.intro}</p>
      </div>
      <FoodListEditor foods={foods} suggestions={suggestions} />
      <StartForm confirmed={!!profile?.eligibleConfirmedAt} hasFoods={foods.length > 0} />
    </>
  );
}

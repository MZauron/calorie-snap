import { ButtonLink } from "@/components/Button";
import { DarkScreen } from "@/components/DarkScreen";
import { Row } from "@/components/Row";
import { requireUser } from "@/lib/auth/require-user";
import { recentMeals } from "@/lib/db/meals";
import { enCA } from "@/lib/i18n/en-CA";
import { addRecentAction } from "./actions";
import { kcalLeftToday } from "./kcal-left";

const t = enCA.scan;

// Scan (DESIGN.md "Screens"): the camera comes with T11; until then, Add it manually and Or log a recent meal.
export default async function ScanPage() {
  const user = await requireUser();
  const [{ left }, recent] = await Promise.all([kcalLeftToday(user.id), recentMeals(user.id)]);
  return (
    <DarkScreen>
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-title text-title font-bold leading-tight tracking-tight">{t.title}</h1>
        {left !== null ? <p className="pt-2 text-[15px] font-semibold text-mint">{t.kcalLeft(left)}</p> : null}
      </div>
      <div className="flex aspect-square w-full items-center justify-center rounded-card border-2 border-dashed border-white/25 p-6 text-center text-white/70">
        {t.placeholder}
      </div>
      <ButtonLink href="/scan/manual" variant="secondary" fullWidth>
        {t.manual}
      </ButtonLink>

      {recent.length > 0 ? (
        <section aria-labelledby="recent" className="flex flex-col gap-2">
          <h2 id="recent" className="font-semibold text-white/80">
            {t.recent}
          </h2>
          <ul className="rounded-card bg-night-card px-4">
            {recent.map((meal) => (
              <li key={meal.id} className="flex items-center gap-2 border-b border-white/10 last:border-0 [&_p]:text-white [&_p+p]:text-white/60">
                <div className="min-w-0 flex-1">
                  <Row title={meal.name} detail={t.recentDetail(meal.kcal, Math.round(meal.protein))} />
                </div>
                <form action={addRecentAction}>
                  <input type="hidden" name="mealId" value={meal.id} />
                  <button
                    type="submit"
                    aria-label={t.addAgain(meal.name)}
                    className="flex size-touch items-center justify-center rounded-full bg-mint text-xl font-bold text-night focus-visible:outline-2 focus-visible:outline-mint"
                  >
                    +
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ButtonLink href="/today" variant="dark" fullWidth className="mt-auto border border-white/20">
        {t.cancel}
      </ButtonLink>
    </DarkScreen>
  );
}

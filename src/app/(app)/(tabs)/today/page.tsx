import { requireUser } from "@/lib/auth/require-user";
import { countLoggedDays, loggedDays } from "@/lib/db/daily-totals";
import { listFoods } from "@/lib/db/liked-foods";
import { listMealsForDay } from "@/lib/db/meals";
import { DEMO_FOODS } from "@/lib/demo/example";
import { suggestMeals } from "@/lib/domain/ideas";
import { computeToday } from "@/lib/domain/today-view";
import { ideasAi } from "@/lib/integrations/ai";
import { INSTALL_HINT_DAYS } from "@/lib/rules/config";
import { installHintDue } from "@/lib/rules/days";
import { loadPerson } from "../../person";
import { InstallHint } from "./InstallHint";
import { TodayView } from "./TodayView";

// Today (DESIGN.md "Screens"): the date, the ring card, Macros with the protein tip, Meal suggestions, the food log and the burn
// footer. The day is the user's day: local_date = today in their zone (CS-08). While the simulated example is showing, its
// rows and its person, read-only (CS-21).
export default async function TodayPage() {
  const user = await requireUser();
  const person = await loadPerson(user.id);
  const { today, zone, demo } = person;
  const [meals, days, foods, daysLogged] = await Promise.all([
    listMealsForDay(user.id, today, demo),
    loggedDays(user.id, person.latest?.date ?? person.startDate ?? today, demo),
    demo ? DEMO_FOODS.map((name) => ({ id: name, name })) : listFoods(user.id),
    // The example's days don't count: its person isn't using the app yet.
    demo ? 0 : countLoggedDays(user.id, INSTALL_HINT_DAYS),
  ]);
  const context = { today, startDate: person.startDate, latestCheckIn: person.latest, loggedDays: days };
  const view = computeToday(person.fields, context, meals);
  const ideas = await suggestMeals(ideasAi(), { liked: foods.map((f) => f.name), kcalLeft: view.summary?.left ?? 0, proteinLeft: view.macros?.protein.toGo ?? 0 });
  return (
    <TodayView
      zone={zone}
      fields={person.fields}
      context={context}
      initialMeals={meals}
      ideas={ideas}
      readOnly={demo}
      hint={installHintDue(daysLogged) ? <InstallHint /> : null}
    />
  );
}

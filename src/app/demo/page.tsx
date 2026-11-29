import { MEAL_TEMPLATES } from "@/lib/catalog/meals";
import { computeToday } from "@/lib/domain/today-view";
import { mealIdeas } from "@/lib/rules/ideas";
import { TodayView } from "../(app)/(tabs)/today/TodayView";
import { DEMO_ZONE, demoMealsOn, demoToday } from "./data";

export const dynamic = "force-dynamic";

// Today in the simulated example: 1190 of 2220 kcal eaten, 1030 left, as in the prototype.
export default function DemoTodayPage() {
  const { today, data, days } = demoToday();
  const meals = demoMealsOn(data, today);
  const context = { today, startDate: data.startDate, latestCheckIn: data.checkIns.at(-1)!, loggedDays: days };
  const view = computeToday(data.fields, context, meals);
  const ideas = mealIdeas({ templates: MEAL_TEMPLATES, liked: data.foods, kcalLeft: view.summary?.left ?? 0, proteinLeft: view.macros?.protein.toGo ?? 0 });
  return <TodayView zone={DEMO_ZONE} fields={data.fields} context={context} initialMeals={meals} ideas={ideas} readOnly />;
}

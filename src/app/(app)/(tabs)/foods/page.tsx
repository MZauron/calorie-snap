import { Card } from "@/components/Card";
import { requireUser } from "@/lib/auth/require-user";
import { QUICK_FOODS } from "@/lib/catalog/quick-foods";
import { listFoods } from "@/lib/db/liked-foods";
import { enCA } from "@/lib/i18n/en-CA";
import { quickChips } from "@/lib/rules/foods";
import { DEMO_FOODS } from "@/lib/demo/example";
import { FoodListEditor } from "../../FoodListEditor";
import { FoodsReadOnly } from "../../FoodsReadOnly";
import { loadPerson } from "../../person";

// Foods (DESIGN.md "Screens"; CS-18): add a food, the common foods not yet on the list, and My food list. The same actions as
// Start (T07); the meal ideas on Today come from this list (CS-17).
export default async function FoodsPage() {
  const user = await requireUser();
  const person = await loadPerson(user.id);
  if (person.demo) return <FoodsReadOnly foods={DEMO_FOODS} />;
  const foods = await listFoods(user.id);
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.foods.title}</h1>
        <p className="text-muted">{enCA.foods.intro}</p>
      </div>
      <Card>
        <FoodListEditor
          foods={foods}
          suggestions={quickChips(QUICK_FOODS, foods.map((f) => f.name), QUICK_FOODS.length)}
          chipsFirst
          tapToAdd={enCA.foods.tapToAdd}
        />
      </Card>
    </>
  );
}

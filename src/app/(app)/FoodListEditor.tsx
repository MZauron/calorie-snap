"use client";
// The food list editor (CS-18): add box, "Added: …", My food list with ×, and the "Or tap to add" chips. Start (T07) and the Foods
// tab (T19) use it. Every change is a server action; the page shows the saved list again afterwards.

import { useActionState } from "react";
import { Button } from "@/components/Button";
import { Chip } from "@/components/Chip";
import { enCA } from "@/lib/i18n/en-CA";
import { addFoodAction, removeFoodAction, type AddFoodState } from "./food-list-actions";

const t = enCA.foodList;

export function FoodListEditor({
  foods,
  suggestions,
  chipsFirst = false,
  tapToAdd = t.tapToAdd,
}: {
  foods: { id: string; name: string }[];
  suggestions: string[];
  /** Foods (T19) puts the chips before the list; Start puts the list first (DESIGN.md "Screens"). */
  chipsFirst?: boolean;
  tapToAdd?: string;
}) {
  const [state, add, pending] = useActionState<AddFoodState, FormData>(addFoodAction, { round: 0 });

  const list = (
    <section aria-labelledby="my-foods" className="flex flex-col gap-3">
      <h2 id="my-foods" className="font-semibold">
        {t.listTitle(foods.length)}
      </h2>
      {foods.length === 0 ? (
        <p className="text-muted">{t.nothingYet}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {foods.map((food) => (
            <li key={food.id}>
              <form action={removeFoodAction}>
                <input type="hidden" name="foodId" value={food.id} />
                <Chip type="submit" variant="selected" label={food.name} />
              </form>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  const chips =
    suggestions.length > 0 ? (
      <section aria-labelledby="tap-to-add" className="flex flex-col gap-3">
        <h2 id="tap-to-add" className="font-semibold">
          {tapToAdd}
        </h2>
        <form action={add}>
          <ul className="flex flex-wrap gap-2">
            {suggestions.map((name) => (
              <li key={name}>
                <Chip type="submit" name="name" value={name} variant="add" label={name} disabled={pending} />
              </li>
            ))}
          </ul>
        </form>
      </section>
    ) : null;

  return (
    <div className="flex flex-col gap-6">
      <form key={state.round} action={add} noValidate className="flex flex-col gap-2">
        <label htmlFor="food-name" className="text-label font-semibold text-muted">
          {t.addLabel}
        </label>
        <div className="flex gap-2">
          <input
            id="food-name"
            name="name"
            type="text"
            autoComplete="off"
            maxLength={60}
            defaultValue={state.typed ?? ""}
            placeholder={t.addPlaceholder}
            aria-invalid={state.error ? true : undefined}
            aria-describedby={state.error ? "food-error" : undefined}
            className="h-button min-w-0 flex-1 rounded-button border border-line bg-card px-4 text-body"
          />
          <Button type="submit" variant="main" disabled={pending}>
            {t.add}
          </Button>
        </div>
        {state.error ? (
          <p id="food-error" role="alert" className="text-label text-over-text">
            {state.error}
          </p>
        ) : (
          <p role="status" className="min-h-5 text-label font-semibold text-primary">
            {state.added ? t.added(state.added) : ""}
          </p>
        )}
      </form>
      {chipsFirst ? chips : list}
      {chipsFirst ? list : chips}
    </div>
  );
}

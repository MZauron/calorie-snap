"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { FOODS, POPULAR_FOODS, type CatalogFood } from "@/lib/catalog/foods";
import { searchFoods } from "@/lib/catalog/search";
import { enCA } from "@/lib/i18n/en-CA";
import { checkMeal } from "@/lib/rules/meals";
import type { MealType } from "@/lib/rules/types";
import { addMealAction } from "../actions";
import { ReviewCard, type ReviewItem } from "../ReviewCard";

const t = enCA.manual;
const g = (n: number) => Math.round(n);

type Picked = { item: ReviewItem; add: (portion: number, mealType: MealType) => Promise<string | undefined> };

function FoodButton({ food, onPick }: { food: CatalogFood; onPick: () => void }) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-label={t.pick(food.name, food.kcal)}
      className="flex min-h-touch w-full items-center gap-3 border-b border-line py-2 text-left last:border-0 focus-visible:outline-2 focus-visible:outline-primary"
    >
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{food.name}</span>
        <span className="block text-label text-muted">
          {food.portion} · {t.macros(g(food.protein), g(food.carbs), g(food.fat))}
        </span>
      </span>
      <span className="shrink-0 font-semibold">{food.kcal}</span>
    </button>
  );
}

export function ManualAdd({ kcalLeft, zone }: { kcalLeft: number | null; zone: string }) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Picked | null>(null);
  const [quickName, setQuickName] = useState("");
  const [quickKcal, setQuickKcal] = useState("");
  const [quickError, setQuickError] = useState<string>();
  const results = searchFoods(FOODS, query);

  const pickFood = (food: CatalogFood) =>
    setPicked({
      item: { name: food.name, portion: food.portion, base: food },
      add: async (portion, mealType) => (await addMealAction({ kind: "catalog", foodId: food.id, portion, mealType }))?.error,
    });

  const quickAdd = () => {
    const name = quickName.replace(/\s+/g, " ").trim();
    const kcal = Number(quickKcal);
    // The same rule the server runs (CS-19), so a mistake shows before the review card.
    const decision = checkMeal({ name, kcal, protein: 0, carbs: 0, fat: 0, portion: 1, source: "quick_add" });
    if (!decision.ok) {
      setQuickError(enCA.errors.MEAL_INVALID);
      return;
    }
    setQuickError(undefined);
    setPicked({
      item: { name, portion: enCA.review.portionValue(1), base: { kcal, protein: 0, carbs: 0, fat: 0 } },
      add: async (portion, mealType) => (await addMealAction({ kind: "quick", name, kcal, portion, mealType }))?.error,
    });
  };

  if (picked) return <ReviewCard item={picked.item} kcalLeft={kcalLeft} zone={zone} onBack={() => setPicked(null)} onAdd={picked.add} />;

  return (
    <div className="flex flex-col gap-5">
      <Link href="/scan" className="flex min-h-touch w-fit items-center font-semibold text-mint">
        {t.back}
      </Link>
      <h1 className="font-title text-title font-bold leading-tight tracking-tight">{t.title}</h1>

      <Card className="flex flex-col gap-3 text-ink">
        <label htmlFor="food-search" className="font-semibold">
          {t.searchLabel}
        </label>
        <input
          id="food-search"
          type="search"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="h-button rounded-button border border-line bg-card px-4 text-body"
        />
        {query.trim() ? (
          results.length ? (
            <ul aria-label={t.results}>
              {results.map((food) => (
                <li key={food.id}>
                  <FoodButton food={food} onPick={() => pickFood(food)} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[15px] text-muted">{t.noResults}</p>
          )
        ) : null}
      </Card>

      {!query.trim() ? (
        <Card className="flex flex-col gap-1 text-ink">
          <h2 className="font-semibold">{t.popular}</h2>
          <ul>
            {POPULAR_FOODS.map((food) => (
              <li key={food.id}>
                <FoodButton food={food} onPick={() => pickFood(food)} />
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card className="flex flex-col gap-3 text-ink">
        <h2 className="font-semibold">{t.quickTitle}</h2>
        <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor="quick-name" className="text-label font-semibold text-muted">
              {t.quickFood}
            </label>
            <input id="quick-name" value={quickName} onChange={(e) => setQuickName(e.target.value)} maxLength={80} autoComplete="off" className="h-button min-w-0 rounded-button border border-line px-4" />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor="quick-kcal" className="text-label font-semibold text-muted">
              {t.quickKcal}
            </label>
            <input id="quick-kcal" value={quickKcal} onChange={(e) => setQuickKcal(e.target.value)} inputMode="numeric" maxLength={4} autoComplete="off" className="h-button min-w-0 rounded-button border border-line px-4" />
          </div>
        </div>
        {quickError ? (
          <p role="alert" className="text-label text-over-text">
            {quickError}
          </p>
        ) : null}
        <Button variant="dark" fullWidth onClick={quickAdd} className="bg-mint text-night">
          {t.continue}
        </Button>
      </Card>
    </div>
  );
}

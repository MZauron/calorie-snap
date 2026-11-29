"use client";
// The review card (T10, and T11's estimate card later): portion, Which meal?, "After this you'll have N kcal left", Add to today.

import { useState, useTransition } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Segmented } from "@/components/Segmented";
import { Tile } from "@/components/Tile";
import { scale, type Scaled } from "@/lib/domain/add-meal";
import { enCA } from "@/lib/i18n/en-CA";
import { PORTION } from "@/lib/rules/config";
import { stepPortion } from "@/lib/rules/estimate";
import { mealTypeAt } from "@/lib/rules/today";
import type { MealType } from "@/lib/rules/types";

const t = enCA.review;
const MEALS: MealType[] = ["breakfast", "lunch", "dinner", "snack"];

export type ReviewItem = { name: string; portion: string; base: Scaled };

export function ReviewCard({
  item,
  kcalLeft,
  zone,
  onBack,
  onAdd,
}: {
  item: ReviewItem;
  kcalLeft: number | null;
  zone: string;
  onBack: () => void;
  /** Saves; resolves with an error message when it didn't. */
  onAdd: (portion: number, mealType: MealType) => Promise<string | undefined>;
}) {
  const [portion, setPortion] = useState(1);
  // CS-16: pre-selected from the time now, in the person's zone; always changeable.
  const [mealType, setMealType] = useState<MealType>(() => mealTypeAt(new Date(), zone));
  const [error, setError] = useState<string>();
  const [pending, startAdding] = useTransition();
  const totals = scale(item.base, portion);
  const after = kcalLeft === null ? null : kcalLeft - totals.kcal;
  const g = (n: number) => Math.round(n);

  return (
    <Card className="flex flex-col gap-5 text-ink" data-testid="review-card">
      <div className="flex flex-col gap-1">
        <h2 className="font-title text-2xl font-bold leading-tight">{item.name}</h2>
        <p className="text-[15px] text-muted">{item.portion}</p>
      </div>
      <p className="font-title text-number font-bold leading-none" data-testid="review-kcal">
        {totals.kcal} <span className="text-xl text-muted">{t.kcal}</span>
      </p>
      <div className="grid grid-cols-3 gap-2">
        <Tile label={enCA.today.protein} value={`${g(totals.protein)} g`} tone="protein" />
        <Tile label={enCA.today.carbs} value={`${g(totals.carbs)} g`} tone="carbs" />
        <Tile label={enCA.today.fat} value={`${g(totals.fat)} g`} tone="fat" />
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="font-semibold" id="portion-label">
          {t.portion}
        </span>
        <div className="flex items-center gap-2" role="group" aria-labelledby="portion-label">
          <Button compact aria-label={t.less} disabled={portion <= PORTION.min} onClick={() => setPortion((p) => stepPortion(p, -1))}>
            −
          </Button>
          <output aria-live="polite" className="min-w-14 text-center font-title text-xl font-bold">
            {t.portionValue(portion)}
          </output>
          <Button compact aria-label={t.more} disabled={portion >= PORTION.max} onClick={() => setPortion((p) => stepPortion(p, 1))}>
            +
          </Button>
        </div>
      </div>

      <Segmented
        name="mealType"
        legend={t.whichMeal}
        value={mealType}
        onChange={setMealType}
        options={MEALS.map((m) => ({ value: m, label: enCA.today.mealType[m] }))}
      />

      {after !== null ? <p className="text-[15px] text-muted">{after >= 0 ? t.afterLeft(after) : t.afterOver(-after)}</p> : null}
      {error ? (
        <p role="alert" className="text-label text-over-text">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <Button
          variant="main"
          fullWidth
          disabled={pending}
          onClick={() =>
            startAdding(async () => {
              setError(await onAdd(portion, mealType));
            })
          }
        >
          {t.add}
        </Button>
        <Button fullWidth onClick={onBack} disabled={pending}>
          {t.back}
        </Button>
      </div>
    </Card>
  );
}

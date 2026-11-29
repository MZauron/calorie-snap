"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { MacroBar } from "@/components/MacroBar";
import { Row } from "@/components/Row";
import { Segmented } from "@/components/Segmented";
import { Toast } from "@/components/Toast";
import type { DayView } from "@/lib/domain/history";
import type { MealRow, MealSnapshot } from "@/lib/domain/meals";
import { enCA } from "@/lib/i18n/en-CA";
import { PORTION } from "@/lib/rules/config";
import { stepPortion } from "@/lib/rules/estimate";
import { localMinutes } from "@/lib/rules/time";
import type { ProteinProgress, TargetProgress } from "@/lib/rules/today";
import type { MealType } from "@/lib/rules/types";
import { removeMealAction, restoreMealAction } from "../../../today/actions";
import { editMealAction } from "./actions";

const t = enCA.day;
const td = enCA.today;
const f = enCA.format;
const g = (n: number) => Math.round(n);
const MEALS: MealType[] = ["breakfast", "lunch", "dinner", "snack"];

/** A past day's macros say "short" where Today says "to go" (DESIGN.md "Day detail"). */
const proteinDetail = (p: ProteinProgress) => `${td.grams(g(p.eaten), p.target)} · ${p.met ? td.goalMet : t.short(g(p.toGo))}`;
const targetDetail = (p: TargetProgress) =>
  `${td.grams(g(p.eaten), p.target)} · ${p.state === "to_go" ? t.short(g(p.toGo)) : p.state === "over" ? td.gramsOver(g(p.over)) : td.onTarget}`;

/** The portion the row shows: meals keep their own; a change scales them on the server (src/lib/domain/edit-meal.ts). */
function Editor({ meal, onDone }: { meal: MealRow; onDone: (changed: boolean) => void }) {
  const [portion, setPortion] = useState(meal.portion ?? 1);
  const [mealType, setMealType] = useState<MealType>(meal.mealType);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <Card className="flex flex-col gap-4 border border-line" data-testid="meal-editor">
      <h3 className="font-semibold">
        {t.editTitle}: {meal.name}
      </h3>
      <div className="flex items-center justify-between gap-3">
        <span className="font-semibold" id="edit-portion">
          {enCA.review.portion}
        </span>
        <div className="flex items-center gap-2" role="group" aria-labelledby="edit-portion">
          <Button compact aria-label={enCA.review.less} disabled={portion <= PORTION.min} onClick={() => setPortion((p) => stepPortion(p, -1))}>
            −
          </Button>
          <output aria-live="polite" className="min-w-14 text-center font-title text-xl font-bold">
            {enCA.review.portionValue(portion)}
          </output>
          <Button compact aria-label={enCA.review.more} disabled={portion >= PORTION.max} onClick={() => setPortion((p) => stepPortion(p, 1))}>
            +
          </Button>
        </div>
      </div>
      <Segmented name={`edit-${meal.id}`} legend={enCA.review.whichMeal} value={mealType} onChange={setMealType} options={MEALS.map((m) => ({ value: m, label: td.mealType[m] }))} />
      {error ? (
        <p role="alert" className="text-label text-over-text">
          {error}
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        <Button fullWidth disabled={pending} onClick={() => onDone(false)}>
          {t.cancel}
        </Button>
        <Button
          variant="main"
          fullWidth
          disabled={pending}
          onClick={() =>
            start(async () => {
              if (await editMealAction({ mealId: meal.id, portion, mealType })) onDone(true);
              else setError(t.saveFailed);
            })
          }
        >
          {t.save}
        </Button>
      </div>
    </Card>
  );
}

export function DayDetail({ zone, meals, view, readOnly = false }: { zone: string; meals: MealRow[]; view: DayView; /** The simulated example. */ readOnly?: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; undo?: MealSnapshot } | null>(null);

  async function remove(meal: MealRow) {
    const removed = await removeMealAction(meal.id);
    setNotice(removed ? { text: td.removed, undo: removed } : { text: td.removeFailed });
    router.refresh();
  }
  async function undo(snapshot: MealSnapshot) {
    setNotice(null);
    if (!(await restoreMealAction(snapshot))) setNotice({ text: td.undoFailed });
    router.refresh();
  }

  return (
    <>
      <Card className="flex flex-col gap-3" data-testid="day-summary">
        <p className="font-title text-2xl font-bold">{t.eatenOf(f.number(view.eaten), f.number(view.limit))}</p>
        {view.status === "too_low" ? (
          <p className="rounded-button bg-over-tint p-3 text-[15px] text-over-text" data-testid="too-low">
            {t.tooLow(view.minimum)}
          </p>
        ) : null}
      </Card>

      {meals.length > 0 ? (
        <Card className="flex flex-col gap-1" data-testid="day-deficit">
          <h2 className="font-title text-xl font-bold">{t.deficit}</h2>
          <p className="text-2xl font-semibold">{t.kcal(f.number(view.deficit))}</p>
          {view.deficit > 0 ? <p className="text-muted">{t.fat(view.fatGrams)}</p> : null}
        </Card>
      ) : null}

      <Card className="flex flex-col gap-4">
        <h2 className="font-title text-xl font-bold">{t.macros}</h2>
        <MacroBar macro="protein" name={td.protein} eaten={view.macros.protein.eaten} target={view.macros.protein.target} detail={proteinDetail(view.macros.protein)} />
        <MacroBar macro="carbs" name={td.carbs} eaten={view.macros.carbs.eaten} target={view.macros.carbs.target} detail={targetDetail(view.macros.carbs)} />
        <MacroBar macro="fat" name={td.fat} eaten={view.macros.fat.eaten} target={view.macros.fat.target} detail={targetDetail(view.macros.fat)} />
      </Card>

      <Card className="flex flex-col gap-2" data-testid="what-you-ate">
        <h2 className="font-title text-xl font-bold">{t.whatYouAte(meals.length)}</h2>
        {meals.length === 0 ? <p className="text-muted">{t.nothing}</p> : null}
        <ul>
          {meals.map((meal) => (
            <li key={meal.id} className="flex flex-col gap-2 border-b border-line last:border-0">
              <Row
                title={meal.name}
                detail={td.mealDetail(td.mealType[meal.mealType], f.clock(localMinutes(new Date(meal.eatenAt), zone)), g(meal.protein), g(meal.carbs), g(meal.fat))}
                value={td.kcal(meal.kcal)}
                onRemove={view.editable && !readOnly ? () => void remove(meal) : undefined}
              />
              {view.editable && !readOnly && editing !== meal.id ? (
                <Button compact variant="secondary" className="mb-2 w-fit" aria-label={t.edit(meal.name)} onClick={() => setEditing(meal.id)}>
                  {enCA.day.editTitle}
                </Button>
              ) : null}
              {editing === meal.id ? (
                <Editor
                  meal={meal}
                  onDone={(changed) => {
                    setEditing(null);
                    if (changed) router.refresh();
                  }}
                />
              ) : null}
            </li>
          ))}
        </ul>
      </Card>
      {notice ? <Toast action={notice.undo ? { label: enCA.toast.undo, onClick: () => void undo(notice.undo!) } : undefined}>{notice.text}</Toast> : null}
    </>
  );
}

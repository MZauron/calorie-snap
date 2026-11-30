"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/components/Button";
import { Card } from "@/components/Card";
import { MacroBar } from "@/components/MacroBar";
import { Ring } from "@/components/Ring";
import { Row } from "@/components/Row";
import { Toast } from "@/components/Toast";
import type { MealRow, MealSnapshot } from "@/lib/domain/meals";
import type { ProfileContext, ProfileFields } from "@/lib/domain/profile-view";
import { computeToday } from "@/lib/domain/today-view";
import { enCA } from "@/lib/i18n/en-CA";
import { localMinutes } from "@/lib/rules/time";
import type { IdeasDecision } from "@/lib/rules/ideas";
import type { ProteinProgress, TargetProgress } from "@/lib/rules/today";
import { removeMealAction, restoreMealAction, syncTimezoneAction } from "./actions";
import { MealIdeas } from "./MealIdeas";

const t = enCA.today;
const f = enCA.format;
const g = (n: number) => Math.round(n);

/** "71 / 135 g · 64 g to go" (protein is a minimum; carbs and fat are targets, Q10). */
function proteinDetail(p: ProteinProgress) {
  return `${t.grams(g(p.eaten), p.target)} · ${p.met ? t.goalMet : t.toGo(g(p.toGo))}`;
}
function targetDetail(p: TargetProgress) {
  const state = p.state === "to_go" ? t.toGo(g(p.toGo)) : p.state === "over" ? t.gramsOver(g(p.over)) : t.onTarget;
  return `${t.grams(g(p.eaten), p.target)} · ${state}`;
}

type Notice = { text: string; undo?: MealSnapshot } | null;

export function TodayView({
  zone,
  fields,
  context,
  initialMeals,
  ideas,
  readOnly = false,
  hint = null,
}: {
  zone: string;
  fields: ProfileFields;
  context: ProfileContext;
  initialMeals: MealRow[];
  /** CS-17, worked out on the server for what was left when the page loaded (a change reloads it). */
  ideas: IdeasDecision;
  /** The simulated example (CS-21): everything shows, nothing can be changed. */
  readOnly?: boolean;
  /** The "Add to Home Screen" tip (T21), above the food log. */
  hint?: React.ReactNode;
}) {
  const router = useRouter();
  const [meals, setMeals] = useState(initialMeals);
  const [notice, setNotice] = useState<Notice>(null);
  // A fresh list from the server (after a refresh) replaces the one on screen.
  const [shown, setShown] = useState(initialMeals);
  if (shown !== initialMeals) {
    setShown(initialMeals);
    setMeals(initialMeals);
  }

  // Removals and Undos still on their way: leaving the page asks first, so nothing is lost by switching tabs at once.
  const pending = useRef(0);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current > 0) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  async function track<T>(work: Promise<T>): Promise<T> {
    pending.current += 1;
    try {
      return await work;
    } finally {
      pending.current -= 1;
    }
  }

  // The day is the person's day: if this browser is in another zone than the one saved, save it and show that day.
  useEffect(() => {
    const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (readOnly || !browserZone || browserZone === zone) return;
    void syncTimezoneAction(browserZone).then((changed) => changed && router.refresh());
  }, [zone, router, readOnly]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const view = computeToday(fields, context, meals);
  const { summary, numbers, macros, tip } = view;

  async function remove(meal: MealRow) {
    setMeals((list) => list.filter((m) => m.id !== meal.id));
    const removed = await track(removeMealAction(meal.id));
    if (!removed) {
      setMeals((list) => (list.some((m) => m.id === meal.id) ? list : [...list, meal].sort((a, b) => a.eatenAt.localeCompare(b.eatenAt))));
      setNotice({ text: t.removeFailed });
      return;
    }
    setNotice({ text: t.removed, undo: removed });
    router.refresh();
  }

  async function undo(snapshot: MealSnapshot) {
    setNotice(null);
    const ok = await track(restoreMealAction(snapshot));
    if (!ok) setNotice({ text: t.undoFailed });
    router.refresh();
  }

  return (
    <>
      <div className="flex flex-col gap-1">
        <p className="text-label font-semibold text-muted">{f.dayTitle(context.today)}</p>
        <h1 className="font-title text-title font-bold leading-tight tracking-tight">{t.title}</h1>
      </div>

      {!summary || !numbers ? (
        <Card className="flex flex-col gap-3">
          <p className="text-muted">{t.incomplete}</p>
          <ButtonLink href="/profile" variant="main" fullWidth>
            {t.goToProfile}
          </ButtonLink>
        </Card>
      ) : (
        <>
          <Card data-testid="ring-card" className="flex flex-col gap-5">
            <div className="mx-auto w-48">
              <Ring eaten={summary.eaten} limit={numbers.limit} label={t.ringLabel(summary.over > 0 ? summary.over : summary.left, summary.over > 0)}>
                <span className={`font-title text-number font-bold leading-none ${summary.over > 0 ? "text-over-text" : "text-ink"}`}>
                  {summary.over > 0 ? summary.over : summary.left}
                </span>
                <span className="text-label text-muted">{summary.over > 0 ? `kcal ${t.over}` : `kcal ${t.left}`}</span>
              </Ring>
            </div>
            <dl className="grid grid-cols-3 gap-2 text-center">
              {(
                [
                  [t.dailyLimit, t.kcal(numbers.limit)],
                  [t.eaten, t.kcal(summary.eaten)],
                  [t.deficitSoFar, t.kcal(f.number(summary.deficitSoFar))],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="flex flex-col gap-0.5">
                  <dt className="text-label text-muted">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-center text-[15px] text-muted">{t.endsNear(summary.endsNear)}</p>
          </Card>

          {macros ? (
            <Card className="flex flex-col gap-4">
              <h2 className="font-title text-xl font-bold">{t.macros}</h2>
              <MacroBar macro="protein" name={t.protein} eaten={macros.protein.eaten} target={macros.protein.target} detail={proteinDetail(macros.protein)} />
              <MacroBar macro="carbs" name={t.carbs} eaten={macros.carbs.eaten} target={macros.carbs.target} detail={targetDetail(macros.carbs)} />
              <MacroBar macro="fat" name={t.fat} eaten={macros.fat.eaten} target={macros.fat.target} detail={targetDetail(macros.fat)} />
              {tip ? <p className="rounded-button bg-primary-tint p-3 text-[15px] text-primary">{t.tip(tip.grams, tip.kcal)}</p> : null}
            </Card>
          ) : null}

          <MealIdeas decision={ideas} kcalLeft={summary.left} today={context.today} zone={zone} readOnly={readOnly} />
        </>
      )}

      {hint}

      <Card className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-title text-xl font-bold">{t.log}</h2>
          {readOnly ? null : (
            <ButtonLink href="/scan" compact variant="secondary" aria-label={t.addFoodLabel}>
              {t.addFood}
            </ButtonLink>
          )}
        </div>
        {meals.length === 0 ? (
          <div className="flex flex-col gap-3 py-2">
            <p className="text-muted">{t.empty}</p>
            {readOnly ? null : (
              <ButtonLink href="/scan" variant="main" fullWidth>
                {t.snap}
              </ButtonLink>
            )}
          </div>
        ) : (
          <ul>
            {meals.map((meal) => (
              <li key={meal.id}>
                <Row
                  title={meal.name}
                  detail={t.mealDetail(t.mealType[meal.mealType], f.clock(localMinutes(new Date(meal.eatenAt), zone)), g(meal.protein), g(meal.carbs), g(meal.fat))}
                  value={t.kcal(meal.kcal)}
                  onRemove={readOnly ? undefined : () => void remove(meal)}
                />
              </li>
            ))}
          </ul>
        )}
      </Card>

      {numbers ? <p className="text-label text-muted">{t.footer(f.number(numbers.burn))}</p> : null}

      {notice ? (
        <Toast action={notice.undo ? { label: enCA.toast.undo, onClick: () => void undo(notice.undo!) } : undefined}>{notice.text}</Toast>
      ) : null}
    </>
  );
}

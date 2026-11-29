"use client";
// Meal suggestions on Today (T18; CS-17, Q7): Suggest a meal, the idea card (tag, name, kcal, "You like X & Y", macros),
// Suggest another (not repeated within the day until all are shown), and Log this into the review card.

import { useState, useSyncExternalStore } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { Card } from "@/components/Card";
import { enCA } from "@/lib/i18n/en-CA";
import { nextIdea, type Idea, type IdeasDecision } from "@/lib/rules/ideas";
import type { IsoDate } from "@/lib/rules/types";
import { addMealAction } from "../../scan/actions";
import { ReviewCard } from "../../scan/ReviewCard";

const t = enCA.today;
const g = (n: number) => Math.round(n);

/** The ideas shown today, kept in this browser so a reload doesn't repeat them (only ids: nothing about the person). */
const key = (today: IsoDate) => `calorie-snap:ideas:${today}`;
const readShown = (today: IsoDate): string[] => {
  try {
    return JSON.parse(window.localStorage.getItem(key(today)) ?? "[]");
  } catch {
    return [];
  }
};
const noSubscribe = () => () => {};

export function MealIdeas({
  decision,
  kcalLeft,
  today,
  zone,
  readOnly = false,
}: {
  decision: IdeasDecision;
  kcalLeft: number;
  today: IsoDate;
  zone: string;
  /** The simulated example: ideas show, Log this doesn't. */
  readOnly?: boolean;
}) {
  const [idea, setIdea] = useState<Idea | null>(null);
  const [logging, setLogging] = useState(false);
  const ready = useSyncExternalStore(noSubscribe, () => true, () => false);

  const suggest = () => {
    if (decision.kind !== "ideas") return;
    const next = nextIdea(decision.ideas, ready ? readShown(today) : []);
    try {
      window.localStorage.setItem(key(today), JSON.stringify(next.shown));
    } catch {}
    setIdea(next.idea);
  };

  if (logging && idea) {
    return (
      <ReviewCard
        item={{ name: idea.name, portion: t.serving, base: idea }}
        kcalLeft={kcalLeft}
        zone={zone}
        onBack={() => setLogging(false)}
        onAdd={async (portion, mealType) => {
          const result = await addMealAction({ kind: "idea", ideaId: idea.id, portion, mealType });
          if (!result?.error) {
            setLogging(false);
            setIdea(null);
          }
          return result?.error;
        }}
      />
    );
  }

  return (
    <Card className="flex flex-col gap-3" data-testid="meal-ideas">
      <h2 className="font-title text-xl font-bold">{t.suggestions}</h2>
      {decision.kind === "no_foods" ? (
        <>
          <p className="text-[15px] text-muted">{t.noFoods}</p>
          {readOnly ? null : (
            <ButtonLink href="/foods" variant="secondary" fullWidth>
              {t.goToFoods}
            </ButtonLink>
          )}
        </>
      ) : decision.kind === "too_little" ? (
        <p className="text-[15px] text-muted">{t.tooLittle}</p>
      ) : decision.kind === "none_fit" ? (
        <p className="text-[15px] text-muted">{t.noneFit}</p>
      ) : (
        <>
          <p className="text-[15px] text-muted">{t.suggestionsLine(kcalLeft)}</p>
          {idea ? (
            <div className="flex flex-col gap-2 rounded-button border border-line p-4" data-testid="idea" aria-live="polite">
              <span className="w-fit rounded-chip bg-primary-tint px-2.5 py-0.5 text-label font-semibold text-primary">{t.ideaTag[idea.tag]}</span>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-semibold">{idea.name}</h3>
                <span className="shrink-0 font-semibold">{t.kcal(idea.kcal)}</span>
              </div>
              <p className="text-[15px] text-muted">{t.youLike(idea.liked)}</p>
              <p className="text-label text-muted">{t.ideaMacros(g(idea.protein), g(idea.carbs), g(idea.fat))}</p>
              <div className={`grid gap-2 pt-1 ${readOnly ? "grid-cols-1" : "grid-cols-2"}`}>
                {readOnly ? null : (
                  <Button variant="main" fullWidth onClick={() => setLogging(true)}>
                    {t.logThis}
                  </Button>
                )}
                <Button fullWidth onClick={suggest}>
                  {t.another}
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="secondary" fullWidth onClick={suggest}>
              {t.suggest}
            </Button>
          )}
        </>
      )}
    </Card>
  );
}

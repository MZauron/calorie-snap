"use client";
// The estimate card (T11; CS-14, CS-15): every item can be swapped or removed, extras added, a note applied; then the portion,
// the meal and Add to today. All the maths is src/lib/rules/estimate.ts; the server checks the result again when it's saved.

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { Segmented } from "@/components/Segmented";
import { Tile } from "@/components/Tile";
import { ADD_CHIPS } from "@/lib/catalog/add-chips";
import { ADJUSTMENTS, ADJUSTMENT_IDS, type AdjustmentId } from "@/lib/catalog/adjustments";
import { enCA } from "@/lib/i18n/en-CA";
import { PORTION } from "@/lib/rules/config";
import {
  addItem,
  applyChip,
  applyKcalNote,
  applyReestimate,
  estimateTotals,
  keepNote,
  noteText,
  readNote,
  removeItem,
  setPortion,
  stepPortion,
  swapItem,
  type Estimate,
} from "@/lib/rules/estimate";
import { mealTypeAt } from "@/lib/rules/today";
import type { MealType } from "@/lib/rules/types";
import { reestimateNoteAction, saveEstimateAction } from "./actions";

const t = enCA.scan;
const r = enCA.review;
const MEALS: MealType[] = ["breakfast", "lunch", "dinner", "snack"];
const g = (n: number) => Math.round(n);

export function EstimateCard({ initial, photo, kcalLeft, zone, onRetake }: { initial: Estimate; /** In memory while the card is open, for a note (Q3). */ photo: Blob; kcalLeft: number | null; zone: string; onRetake: () => void }) {
  const [estimate, setEstimate] = useState(initial);
  const [mealType, setMealType] = useState<MealType>(() => mealTypeAt(new Date(), zone));
  const [note, setNote] = useState("");
  const [updates, setUpdates] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  const [pending, startWork] = useTransition();
  const totals = estimateTotals(estimate);
  const after = kcalLeft === null ? null : kcalLeft - totals.kcal;
  const saved = noteText(estimate);

  const chip = (id: AdjustmentId) => {
    const label = t.noteChips[id];
    const a = ADJUSTMENTS[id];
    setEstimate((e) => applyChip(e, id, label));
    setUpdates((u) => [...u, a.kind === "add" ? t.updatedAdded(a.item.name, a.item.kcal) : t.updatedScaled(label)]);
  };

  const applyNote = () => {
    const read = readNote(note);
    setError(undefined);
    if (!read.ok) {
      setError(enCA.errors.NOTE_NOT_UNDERSTOOD);
      return;
    }
    const label = note.replace(/\s+/g, " ").trim();
    if (read.note.kind === "kcal") {
      const kcal = read.note.kcal;
      setEstimate((e) => applyKcalNote(e, kcal, label));
      setUpdates((u) => [...u, t.updatedKcal(kcal)]);
      setNote("");
      return;
    }
    startWork(async () => {
      const form = new FormData();
      form.set("photo", photo, "photo.jpg");
      form.set("note", label);
      const items = await reestimateNoteAction(form).catch((error: unknown) => {
        unstable_rethrow(error); // signed out: let Next go to the sign-in page
        return null;
      });
      if (items) {
        setEstimate((e) => applyReestimate(e, items, label));
        setUpdates((u) => [...u, t.updatedFromNote]);
      } else {
        setEstimate((e) => keepNote(e, label));
        setError(enCA.errors.NOTE_NOT_UNDERSTOOD);
      }
      setNote("");
    });
  };

  const add = () =>
    startWork(async () => {
      setError(undefined);
      const result = await saveEstimateAction(estimate, mealType);
      if (result?.error) setError(result.error);
    });

  return (
    <Card className="flex flex-col gap-5 text-ink" data-testid="estimate-card">
      <div className="flex flex-col gap-1">
        <p className={`text-label font-semibold ${estimate.lowConfidence ? "text-over-text" : "text-primary"}`}>
          {estimate.lowConfidence ? t.lowConfidence : t.confident(Math.round(estimate.confidence * 100))}
        </p>
        <h2 className="font-title text-2xl font-bold leading-tight">{estimate.name}</h2>
      </div>
      <p className="font-title text-number font-bold leading-none" data-testid="estimate-kcal">
        {totals.kcal} <span className="text-xl text-muted">{r.kcal}</span>
      </p>
      <div className="grid grid-cols-3 gap-2">
        <Tile label={enCA.today.protein} value={`${g(totals.protein)} g`} tone="protein" />
        <Tile label={enCA.today.carbs} value={`${g(totals.carbs)} g`} tone="carbs" />
        <Tile label={enCA.today.fat} value={`${g(totals.fat)} g`} tone="fat" />
      </div>

      <section aria-labelledby="found" className="flex flex-col gap-2">
        <div>
          <h3 id="found" className="font-semibold">
            {t.found}
          </h3>
          <p className="text-label text-muted">{t.foundHint}</p>
        </div>
        <ul>
          {estimate.items.map((item, index) => (
            <li key={`${item.name}-${index}`} className="flex items-center gap-2 border-b border-line py-2 last:border-0">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{item.name}</p>
                <p className="text-label text-muted">{t.itemDetail(item.amount, item.kcal)}</p>
                {item.swap ? (
                  <button
                    type="button"
                    onClick={() => setEstimate((e) => swapItem(e, index))}
                    className="mt-1 min-h-touch rounded-chip bg-primary-tint px-3 text-label font-semibold text-primary focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {t.swap(item.swap.name)}
                  </button>
                ) : null}
              </div>
              <button
                type="button"
                aria-label={enCA.chip.remove(item.name)}
                onClick={() => setEstimate((e) => removeItem(e, index))}
                className="flex size-touch shrink-0 items-center justify-center rounded-full text-xl text-muted focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          {ADD_CHIPS.map((c) => (
            <Chip key={c.id} variant="dashed" label={c.label} onClick={() => setEstimate((e) => addItem(e, c.item))} />
          ))}
        </div>
      </section>

      <section aria-labelledby="note-title" className="flex flex-col gap-2">
        <h3 id="note-title" className="font-semibold">
          {t.noteTitle}
        </h3>
        <p className="text-label text-muted">{t.noteHint}</p>
        <div className="flex flex-wrap gap-2">
          {ADJUSTMENT_IDS.map((id) => (
            <Chip key={id} variant="add" label={t.noteChips[id]} pressed={estimate.chips.includes(id)} disabled={estimate.chips.includes(id)} onClick={() => chip(id)} />
          ))}
        </div>
        <label htmlFor="note" className="sr-only">
          {t.noteLabel}
        </label>
        <div className="flex gap-2">
          <input
            id="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            autoComplete="off"
            placeholder={t.noteLabel}
            className="h-button min-w-0 flex-1 rounded-button border border-line px-4"
          />
          <Button variant="dark" disabled={pending || !note.trim()} onClick={applyNote}>
            {t.applyNote}
          </Button>
        </div>
        <div aria-live="polite" className="flex flex-col gap-1 text-label">
          {updates.map((line, i) => (
            <p key={i} className="font-semibold text-primary">
              {line}
            </p>
          ))}
          {saved ? <p className="text-muted">{t.savedWith(saved)}</p> : null}
        </div>
      </section>

      <div className="flex items-center justify-between gap-3">
        <span className="font-semibold" id="estimate-portion">
          {r.portion}
        </span>
        <div className="flex items-center gap-2" role="group" aria-labelledby="estimate-portion">
          <Button compact aria-label={r.less} disabled={estimate.portion <= PORTION.min} onClick={() => setEstimate((e) => setPortion(e, stepPortion(e.portion, -1)))}>
            −
          </Button>
          <output aria-live="polite" className="min-w-14 text-center font-title text-xl font-bold">
            {r.portionValue(estimate.portion)}
          </output>
          <Button compact aria-label={r.more} disabled={estimate.portion >= PORTION.max} onClick={() => setEstimate((e) => setPortion(e, stepPortion(e.portion, 1)))}>
            +
          </Button>
        </div>
      </div>

      {after !== null ? <p className="text-[15px] text-muted">{after >= 0 ? r.afterLeft(after) : r.afterOver(-after)}</p> : null}

      <Segmented name="estimateMeal" legend={r.whichMeal} value={mealType} onChange={setMealType} options={MEALS.map((m) => ({ value: m, label: enCA.today.mealType[m] }))} />

      {error ? (
        <p role="alert" className="text-label text-over-text">
          {error}
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        <Button fullWidth onClick={onRetake} disabled={pending}>
          {t.retake}
        </Button>
        <Button variant="main" fullWidth onClick={add} disabled={pending || (estimate.items.length === 0 && totals.kcal === 0)}>
          {r.add}
        </Button>
      </div>
    </Card>
  );
}

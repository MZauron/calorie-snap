"use client";

import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { Card } from "@/components/Card";
import { NumberedSection } from "@/components/NumberedSection";
import { Segmented } from "@/components/Segmented";
import { Tile } from "@/components/Tile";
import { Toast } from "@/components/Toast";
import { parseProfileForm } from "@/lib/domain/profile";
import { computeProfileView, type ProfileContext } from "@/lib/domain/profile-view";
import type { ProfileFormValues } from "./form-values";
import { enCA } from "@/lib/i18n/en-CA";
import { PACE_OPTIONS } from "@/lib/rules/config";
import { saveProfileAction } from "./actions";

const t = enCA.profile;
const f = enCA.format;

type Field = keyof ProfileFormValues;


const without = (errors: Record<string, string>, field: string) => Object.fromEntries(Object.entries(errors).filter(([k]) => k !== field));

/** A number box with its unit; it saves when the person leaves it. */
function NumberField({
  id,
  label,
  unit,
  value,
  error,
  integer = false,
  onChange,
  onDone,
}: {
  id: Field;
  label: string;
  unit: string;
  value: string;
  error?: string;
  integer?: boolean;
  onChange: (value: string) => void;
  onDone: () => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-label font-semibold text-muted">
        {label}
      </label>
      <div className="flex h-button items-center rounded-button border border-line bg-card pr-3 focus-within:ring-2 focus-within:ring-primary">
        <input
          id={id}
          name={id}
          type="text"
          inputMode={integer ? "numeric" : "decimal"}
          autoComplete="off"
          maxLength={6}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onDone}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-full min-w-0 flex-1 rounded-button bg-transparent px-4 text-body outline-none"
        />
        <span className="text-muted">{unit}</span>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-label text-over-text">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Profile's three numbered sections, the example card and the support card. The numbers are worked out here as the person types
 * (the same rules the server runs); each change is saved when a box is left or a choice is tapped, with a small "Saved".
 */
export type ExampleControls = {
  /** The simulated example is showing (CS-21). */
  showing: boolean;
  load?: () => Promise<void>;
  startFresh?: () => Promise<void>;
};

export function ProfileForm({
  initial,
  eligibleConfirmed,
  context,
  example = { showing: false },
  readOnly = false,
}: {
  initial: ProfileFormValues;
  eligibleConfirmed: boolean;
  context: ProfileContext;
  example?: ExampleControls;
  /** The simulated example: its person is shown, nothing can be changed or saved. */
  readOnly?: boolean;
}) {
  const [values, setValues] = useState(initial);
  // The latest values, for saving from a handler that may run before the next render (typing, then leaving the box at once).
  const latest = useRef(initial);
  const [eligible, setEligible] = useState(eligibleConfirmed);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState(false);
  // Saves run one at a time; while one is on its way, only the latest values wait behind it.
  const saving = useRef<{ inFlight: boolean; queued: { values: ProfileFormValues; eligible: boolean } | null; last: string }>({
    inFlight: false,
    queued: null,
    last: JSON.stringify({ ...initial, eligible: eligibleConfirmed }),
  });

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(false), 2000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Leaving while a change is still being saved asks first, so nothing is lost by going straight to another tab.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (saving.current.inFlight || saving.current.queued) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const { fields } = parseProfileForm(values);
  const view = computeProfileView(fields, context);
  const n = view.numbers;

  const set = (field: Field, value: string) => {
    latest.current = { ...latest.current, [field]: value };
    setValues(latest.current);
    setErrors((e) => without(e, field));
  };

  async function run(next: ProfileFormValues, nextEligible: boolean) {
    const s = saving.current;
    s.inFlight = true;
    setToast(false);
    const snapshot = JSON.stringify({ ...next, eligible: nextEligible });
    const result = await saveProfileAction({ ...next, eligible: nextEligible ? "on" : "" });
    s.inFlight = false;
    if (result.ok) {
      s.last = snapshot;
      setErrors({});
    } else {
      setErrors(Object.fromEntries(result.errors.map((e) => [e.field, e.message])));
    }
    const queued = s.queued;
    s.queued = null;
    if (queued && JSON.stringify({ ...queued.values, eligible: queued.eligible }) !== s.last) return run(queued.values, queued.eligible);
    if (result.ok) setToast(true);
  }

  function save(next: ProfileFormValues, nextEligible: boolean) {
    if (readOnly) return;
    const s = saving.current;
    if (s.inFlight) {
      s.queued = { values: next, eligible: nextEligible };
      return;
    }
    if (JSON.stringify({ ...next, eligible: nextEligible }) === s.last) return;
    void run(next, nextEligible);
  }

  function choose(field: Field, value: string) {
    set(field, value);
    save(latest.current, eligible);
  }
  const done = () => save(latest.current, eligible);

  const pace = Number(values.pace);
  const paceLine = n?.paceCapped ? t.goal.capped(String(n.paceCap)) : pace === 0.5 ? t.goal.perWeekRecommended : t.goal.perWeek;
  const activity = (values.activity || "moderate") as keyof typeof t.about.activityLine;

  return (
    <div className="flex flex-col gap-8">
      <fieldset disabled={readOnly} className="flex flex-col gap-8 disabled:opacity-90">
      <NumberedSection number={1} title={t.about.title} subtitle={t.about.subtitle}>
        <Segmented
          name="sex"
          legend={t.about.sex}
          value={values.sex}
          onChange={(v) => choose("sex", v)}
          options={[
            { value: "female", label: t.about.female },
            { value: "male", label: t.about.male },
          ]}
        />
        <div className="grid grid-cols-3 gap-3">
          <NumberField id="ageYears" label={t.about.age} unit={t.about.years} integer value={values.ageYears} error={errors.ageYears} onChange={(v) => set("ageYears", v)} onDone={done} />
          <NumberField id="heightCm" label={t.about.height} unit={t.about.cm} value={values.heightCm} error={errors.heightCm} onChange={(v) => set("heightCm", v)} onDone={done} />
          <NumberField id="startWeightKg" label={t.about.startWeight} unit={t.about.kg} value={values.startWeightKg} error={errors.startWeightKg} onChange={(v) => set("startWeightKg", v)} onDone={done} />
        </div>
        <div className="flex flex-col gap-2">
          <Segmented
            name="activity"
            legend={t.about.activity}
            value={activity}
            onChange={(v) => choose("activity", v)}
            options={[
              { value: "light", label: t.about.light },
              { value: "moderate", label: t.about.moderate },
              { value: "active", label: t.about.active },
            ]}
          />
          <p className="text-[15px] text-muted">{t.about.activityLine[activity]}</p>
        </div>
      </NumberedSection>

      <NumberedSection number={2} title={t.goal.title} subtitle={t.goal.subtitle}>
        {!eligible && !readOnly ? (
          <div className="flex flex-col gap-1">
            <label className="flex min-h-touch items-start gap-3 text-body">
              <input
                type="checkbox"
                checked={eligible}
                onChange={(e) => {
                  setEligible(e.target.checked);
                  setErrors((e) => without(e, "eligible"));
                  save(latest.current, e.target.checked);
                }}
                aria-describedby={errors.eligible ? "eligible-error" : undefined}
                className="mt-0.5 h-6 w-6 shrink-0 accent-primary"
              />
              <span>{enCA.start.eligibility}</span>
            </label>
            {errors.eligible ? (
              <p id="eligible-error" role="alert" className="text-label text-over-text">
                {errors.eligible}
              </p>
            ) : null}
          </div>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          <NumberField id="goalWeightKg" label={t.goal.goalWeight} unit={t.about.kg} value={values.goalWeightKg} error={errors.goalWeightKg} onChange={(v) => set("goalWeightKg", v)} onDone={done} />
          <Tile label={t.goal.toLose} value={view.timeline ? f.kg(view.timeline.toLoseKg) : t.goal.toLoseEmpty} tone="primary" className="justify-center bg-primary-tint" />
        </div>
        <div className="flex flex-col gap-2">
          <Segmented
            name="pace"
            legend={t.goal.pace}
            value={values.pace}
            onChange={(v) => choose("pace", v)}
            options={PACE_OPTIONS.map((p) => ({ value: String(p), label: t.goal.paceOption(p, !!n && p > n.paceCap) }))}
          />
          <p className="text-[15px] text-muted">{paceLine}</p>
        </div>
        <p data-testid="timeline" className="font-semibold">
          {!view.timeline
            ? t.goal.timelineEmpty
            : view.timeline.reached
              ? t.goal.reached
              : t.goal.timeline(f.kg(view.timeline.toLoseKg), f.aboutWeeks(view.timeline.weeks), f.longDate(view.timeline.date))}
        </p>
      </NumberedSection>

      </fieldset>

      <NumberedSection number={3} title={t.numbers.title} subtitle={t.numbers.subtitle}>
        <Card dark data-testid="daily-numbers" className="flex flex-col gap-4">
          {!n ? (
            <p className="text-white/70">{t.numbers.empty}</p>
          ) : (
            <>
              <dl className="flex flex-col gap-3">
                {(
                  [
                    [t.numbers.burn, n.burn, t.numbers.kcalPerDay, "text-white"],
                    [t.numbers.eatUpTo, n.limit, t.numbers.kcalPerDay, "text-mint"],
                    [t.numbers.protein, n.protein, t.numbers.gPerDay, "text-white"],
                  ] as const
                ).map(([label, value, unit, colour]) => (
                  <div key={label} className="flex items-baseline justify-between gap-3">
                    <dt className="text-white/70">{label}</dt>
                    <dd className={`font-title text-2xl font-bold ${colour}`}>
                      {value} <span className="text-[15px] font-semibold text-white/70">{unit}</span>
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="text-white/80">{t.numbers.deficit(n.deficit)}</p>
              {n.paceCapped ? (
                <p className="flex gap-2 text-[15px] text-over">
                  <span aria-hidden="true">⚠</span>
                  <span>{t.numbers.capped(String(n.paceCap))}</span>
                </p>
              ) : null}
              {n.minimumBinds ? (
                <p className="flex gap-2 text-[15px] text-over">
                  <span aria-hidden="true">⚠</span>
                  <span>{t.numbers.minimum(n.minimum, String(n.effectivePace))}</span>
                </p>
              ) : null}
            </>
          )}
        </Card>
      </NumberedSection>

      <Card className="flex flex-col gap-3" data-testid="example-card">
        <h2 className="font-title text-xl font-bold">{t.example.title}</h2>
        <p className="text-muted">{example.showing ? t.example.viewing : t.example.fresh}</p>
        {/* CS-21: Load writes the example as demo rows; Start fresh deletes only those. In /demo there is no account: sign in. */}
        {example.load ? (
          <form action={example.load}>
            <Button type="submit" variant="secondary" fullWidth disabled={example.showing}>
              {t.example.load}
            </Button>
          </form>
        ) : null}
        {example.startFresh ? (
          <form action={example.startFresh}>
            <Button type="submit" variant="dark" fullWidth disabled={!example.showing}>
              {t.example.startFresh}
            </Button>
          </form>
        ) : (
          <ButtonLink href="/sign-in" variant="dark" fullWidth>
            {enCA.demo.signIn}
          </ButtonLink>
        )}
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="font-title text-xl font-bold">{t.support.title}</h2>
        <p className="text-muted">{t.support.text}</p>
        <ButtonLink href="tel:+18666334220" variant="main" fullWidth>
          {t.support.call}
        </ButtonLink>
        <ButtonLink href="https://nedic.ca" target="_blank" rel="noopener noreferrer" variant="secondary" fullWidth>
          {t.support.chat}
        </ButtonLink>
      </Card>
      <p className="text-label text-muted">{t.support.medical}</p>

      {toast ? <Toast>{t.saved}</Toast> : null}
    </div>
  );
}

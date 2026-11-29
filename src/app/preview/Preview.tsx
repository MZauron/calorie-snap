"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { MacroBar } from "@/components/MacroBar";
import { NumberedSection } from "@/components/NumberedSection";
import { Ring } from "@/components/Ring";
import { Row } from "@/components/Row";
import { Segmented } from "@/components/Segmented";
import { Tile } from "@/components/Tile";
import { Toast } from "@/components/Toast";
import { enCA } from "@/lib/i18n/en-CA";

const t = enCA.preview;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-label font-semibold uppercase tracking-wide text-muted">{title}</h2>
      {children}
    </section>
  );
}

/** Every component in its states, interactive where it can be (T06). */
export function Preview() {
  const [foods, setFoods] = useState<string[]>([t.chipFoods[0]]);
  const [notes, setNotes] = useState<string[]>([]);
  const [pace, setPace] = useState<string>(t.paces[1]);
  const [toast, setToast] = useState(false);
  const [rows, setRows] = useState([
    { title: t.rowTitle, detail: t.rowDetail, value: t.rowValue },
    { title: t.rowTitle2, detail: t.rowDetail2, value: t.rowValue2 },
  ]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(false), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <div className="flex flex-col gap-8">
      <Section title={t.buttons}>
        <Button variant="main" fullWidth>{t.main}</Button>
        <Button variant="secondary" fullWidth>{t.secondary}</Button>
        <Button variant="dark" fullWidth>{t.dark}</Button>
        <Button variant="main" fullWidth disabled>{t.disabled}</Button>
      </Section>

      <Section title={t.chips}>
        <div className="flex flex-wrap gap-2">
          {t.chipFoods.map((food) =>
            foods.includes(food) ? (
              <Chip key={food} variant="selected" label={food} onClick={() => setFoods(foods.filter((f) => f !== food))} />
            ) : (
              <Chip key={food} variant="add" label={food} onClick={() => setFoods([...foods, food])} />
            ),
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {t.chipExtras.map((extra) => (
            <Chip key={extra} variant="dashed" label={extra} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {t.chipNotes.map((note) => (
            <Chip
              key={note}
              variant="add"
              label={note}
              pressed={notes.includes(note)}
              onClick={() => setNotes(notes.includes(note) ? notes.filter((n) => n !== note) : [...notes, note])}
            />
          ))}
        </div>
      </Section>

      <Section title={t.segmented}>
        <Segmented
          name="sex"
          legend={t.sex}
          defaultValue="male"
          options={[
            { value: "female", label: t.female },
            { value: "male", label: t.male },
          ]}
        />
        <Segmented name="pace" legend={t.pace} value={pace} onChange={setPace} options={t.paces.map((p) => ({ value: p, label: p }))} />
      </Section>

      <Section title={t.section}>
        <NumberedSection number={1} title={t.sectionTitle} subtitle={t.sectionSubtitle} />
      </Section>

      <Section title={t.ring}>
        <Card className="flex justify-around gap-4">
          <div className="w-36">
            <Ring eaten={1190} limit={2220} label={t.ringUnder}>
              <span className="font-title text-number font-bold leading-none">1030</span>
              <span className="text-label text-muted">{t.ringLeft}</span>
            </Ring>
          </div>
          <div className="w-36">
            <Ring eaten={2400} limit={2220} label={t.ringOver}>
              <span className="font-title text-number font-bold leading-none text-over-text">180</span>
              <span className="text-label text-muted">{t.ringOverWord}</span>
            </Ring>
          </div>
        </Card>
      </Section>

      <Section title={t.macros}>
        <Card className="flex flex-col gap-4">
          <MacroBar macro="protein" name={t.protein} eaten={71} target={135} detail={t.proteinDetail} />
          <MacroBar macro="carbs" name={t.carbs} eaten={120} target={275} detail={t.carbsDetail} />
          <MacroBar macro="fat" name={t.fat} eaten={75} target={65} detail={t.fatDetail} />
        </Card>
      </Section>

      <Section title={t.tiles}>
        <Card className="grid grid-cols-3 gap-2 p-3">
          <Tile label={t.start} value="86.0 kg" />
          <Tile label={t.now} value="81.8 kg" tone="protein" />
          <Tile label={t.goal} value="75 kg" tone="primary" />
        </Card>
      </Section>

      <Section title={t.rows}>
        <Card className="py-2">
          {rows.map((row) => (
            <Row
              key={row.title}
              {...row}
              onRemove={() => {
                setRows(rows.filter((r) => r.title !== row.title));
                setToast(true);
              }}
            />
          ))}
        </Card>
      </Section>

      <Section title={t.darkCard}>
        <Card dark>{t.darkLine}</Card>
      </Section>

      <Section title={t.toast}>
        <Button onClick={() => setToast(true)}>{t.showToast}</Button>
      </Section>

      {toast ? (
        <Toast action={{ label: enCA.toast.undo, onClick: () => setToast(false) }}>{t.toastText}</Toast>
      ) : null}
    </div>
  );
}

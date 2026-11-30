"use client";
// Scan (T11): the framing hint, the shutter (the phone's own camera through the file input) and Upload; the photo is shrunk to
// 1568 px JPEG in the browser and sent for an estimate; then the estimate card, or what to do when there isn't one.

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { Card } from "@/components/Card";
import { enCA } from "@/lib/i18n/en-CA";
import type { Estimate } from "@/lib/rules/estimate";
import { estimatePhotoAction } from "./actions";
import { EstimateCard } from "./EstimateCard";

const t = enCA.scan;
const LONGEST_SIDE = 1568;

/** Longest side 1568 px, JPEG (DESIGN.md "Platform"). A photo the browser can't decode goes as it is. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", 0.85));
  } catch {
    return file;
  }
}

type State = { step: "camera" } | { step: "reading" } | { step: "estimate"; estimate: Estimate; photo: Blob } | { step: "problem"; message: string; canRetake: boolean };

export function ScanFlow({ kcalLeft, zone, children }: { kcalLeft: number | null; zone: string; children?: React.ReactNode }) {
  const [state, setState] = useState<State>({ step: "camera" });
  const [, startReading] = useTransition();
  const camera = useRef<HTMLInputElement>(null);
  const upload = useRef<HTMLInputElement>(null);

  function read(file: File | undefined) {
    if (!file) return;
    setState({ step: "reading" });
    startReading(async () => {
      const form = new FormData();
      const photo = await shrink(file);
      form.set("photo", photo, "photo.jpg");
      const result = await estimatePhotoAction(form).catch((error: unknown) => {
        unstable_rethrow(error); // signed out: let Next go to the sign-in page
        return { ok: false as const, code: "ESTIMATE_FAILED", message: enCA.errors.ESTIMATE_FAILED }; // no connection, or too big to send
      });
      if (result.ok) setState({ step: "estimate", estimate: result.estimate, photo });
      else setState({ step: "problem", message: result.message, canRetake: result.code !== "SCAN_LIMIT" });
    });
  }
  const retake = () => {
    setState({ step: "camera" });
    if (camera.current) camera.current.value = "";
    if (upload.current) upload.current.value = "";
  };

  const inputs = (
    <>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => read(e.target.files?.[0])} />
      <input ref={upload} type="file" accept="image/*" hidden aria-label={t.uploadLabel} data-testid="upload-input" onChange={(e) => read(e.target.files?.[0])} />
    </>
  );

  if (state.step === "estimate") return <EstimateCard initial={state.estimate} photo={state.photo} kcalLeft={kcalLeft} zone={zone} onRetake={retake} />;

  if (state.step === "problem") {
    return (
      <Card className="flex flex-col gap-3 text-ink">
        <p role="alert" className="font-semibold">
          {state.message}
        </p>
        {state.canRetake ? (
          <Button variant="main" fullWidth onClick={retake}>
            {t.retake}
          </Button>
        ) : null}
        <ButtonLink href="/scan/manual" variant="secondary" fullWidth>
          {t.addManually}
        </ButtonLink>
      </Card>
    );
  }

  return (
    <>
      {inputs}
      <div className="relative flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-card border-2 border-dashed border-mint/60 p-6 text-center">
        {state.step === "reading" ? (
          <p role="status" className="font-semibold text-white">
            {t.reading}
          </p>
        ) : (
          <p className="text-white/80">{t.frameHint}</p>
        )}
      </div>
      <div className="flex items-center justify-between gap-3">
        <Button variant="dark" className="min-w-24 border border-white/25" disabled={state.step === "reading"} onClick={() => upload.current?.click()}>
          {t.upload}
        </Button>
        <button
          type="button"
          aria-label={t.shutter}
          disabled={state.step === "reading"}
          onClick={() => camera.current?.click()}
          className="flex size-20 items-center justify-center rounded-full bg-mint ring-4 ring-mint/30 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint"
        >
          <span className="size-14 rounded-full border-4 border-night" aria-hidden="true" />
        </button>
        <ButtonLink href="/today" variant="dark" className="min-w-24 border border-white/25">
          {t.cancel}
        </ButtonLink>
      </div>
      {state.step === "camera" ? children : null}
    </>
  );
}

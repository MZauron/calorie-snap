"use client";

import { useState } from "react";
import { enCA } from "@/lib/i18n/en-CA";

const t = enCA.progress;

/** The dark encouragement card with ↻ (Q19 lines, CS-20). The page leaves it out after a Too low day. */
export function Encouragement({ first }: { first: number }) {
  const [index, setIndex] = useState(first);
  const lines = t.encouragement;
  return (
    <div className="flex items-start gap-3 rounded-card bg-night p-5 text-white" data-testid="encouragement">
      <span aria-hidden="true" className="text-xl text-mint">
        ★
      </span>
      <div className="flex-1">
        <h2 className="sr-only">{t.encouragementTitle}</h2>
        <p aria-live="polite" className="text-body">
          {lines[index % lines.length]}
        </p>
      </div>
      <button
        type="button"
        aria-label={t.another}
        onClick={() => setIndex((i) => (i + 1) % lines.length)}
        className="-mr-2 -mt-2 flex size-touch shrink-0 items-center justify-center rounded-full text-xl text-white/70 focus-visible:outline-2 focus-visible:outline-mint"
      >
        <span aria-hidden="true">↻</span>
      </button>
    </div>
  );
}

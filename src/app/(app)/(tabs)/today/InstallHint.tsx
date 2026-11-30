"use client";
// "Add to Home Screen" (T21): shown on Today from the third logged day (the page decides), in a phone's browser only.

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { enCA } from "@/lib/i18n/en-CA";
import { hideInstallHint, installHintHidden, installSteps, type InstallSteps } from "@/lib/pwa/install-hint";

const t = enCA.installHint;
const noSubscribe = () => () => {};

function stepsHere(): InstallSteps | null {
  if (installHintHidden()) return null;
  // iPhone also has its own flag for an app opened from the Home Screen.
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  return installSteps({ userAgent: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints, standalone });
}

export function InstallHint() {
  const [hidden, setHidden] = useState(false);
  // Known in the browser only: the server draws nothing.
  const steps = useSyncExternalStore(noSubscribe, stepsHere, () => null);
  if (hidden || !steps) return null;

  return (
    <Card data-testid="install-hint" className="flex flex-col gap-3">
      <h2 className="font-title text-xl font-bold">{t.title}</h2>
      <p className="text-[15px] text-muted">{t.steps[steps]}</p>
      <Button
        compact
        // Q23 default: hidden for good on this device.
        onClick={() => {
          hideInstallHint();
          setHidden(true);
        }}
      >
        {t.hide}
      </Button>
    </Card>
  );
}

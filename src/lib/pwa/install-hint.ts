// The "Add to Home Screen" tip (T21): which steps to show, and whether it was hidden on this device (Q23 default).

export type InstallSteps = "iphone" | "android";

/** The steps for this phone's browser, or null: already opened from the Home Screen, or not a phone or tablet. */
export function installSteps(device: { userAgent: string; maxTouchPoints: number; standalone: boolean }): InstallSteps | null {
  if (device.standalone) return null;
  if (/iPhone|iPad|iPod/.test(device.userAgent)) return "iphone";
  // An iPad's browser says it's a Mac, but no Mac has a touch screen.
  if (/Macintosh/.test(device.userAgent) && device.maxTouchPoints > 1) return "iphone";
  return /Android/.test(device.userAgent) ? "android" : null;
}

const KEY = "calorie-snap:install-hint";

export function installHintHidden(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "hidden";
  } catch {
    return false;
  }
}

export function hideInstallHint(): void {
  try {
    window.localStorage.setItem(KEY, "hidden");
  } catch {
    // The browser blocks storage: the tip is hidden until the page is loaded again.
  }
}

/** Delete my account (T22) leaves nothing of the app's in this browser's storage. */
export function forgetInstallHint(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // The browser blocks storage: then nothing was kept.
  }
}

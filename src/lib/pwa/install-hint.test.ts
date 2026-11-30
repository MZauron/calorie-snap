import { describe, expect, it } from "vitest";
import { installSteps } from "./install-hint";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";

describe("the Home Screen tip's steps", () => {
  it("fit the phone, including an iPad that says it's a Mac", () => {
    expect(installSteps({ userAgent: IPHONE, maxTouchPoints: 5, standalone: false })).toBe("iphone");
    expect(installSteps({ userAgent: MAC, maxTouchPoints: 5, standalone: false })).toBe("iphone");
    expect(installSteps({ userAgent: ANDROID, maxTouchPoints: 5, standalone: false })).toBe("android");
  });
  it("don't show on a computer or once the app is opened from the Home Screen", () => {
    expect(installSteps({ userAgent: MAC, maxTouchPoints: 0, standalone: false })).toBeNull();
    expect(installSteps({ userAgent: IPHONE, maxTouchPoints: 5, standalone: true })).toBeNull();
    expect(installSteps({ userAgent: ANDROID, maxTouchPoints: 5, standalone: true })).toBeNull();
  });
});

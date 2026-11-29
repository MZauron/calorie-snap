// T06: the bottom bar and the raised Scan button, by keyboard and by name, at 375 px with 44 px targets.
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { signIn, sidewaysOverflow, smallTargets } from "./helpers";

test("the bottom bar works by tap and by keyboard, and every screen fits 375 px with 44 px targets", async ({ page, request }) => {
  await signIn(page, request, `tabs-${randomUUID().slice(0, 8)}@example.test`);
  await expect(page).toHaveURL(/\/start$/);
  await page.getByRole("link", { name: "Skip for now" }).click();
  await expect(page).toHaveURL(/\/profile$/);

  const bar = page.getByRole("navigation", { name: "Main" });
  await expect(bar.getByRole("link")).toHaveText(["Today", "Progress", "", "Foods", "Profile"]);
  await expect(bar.getByRole("link", { name: "Profile" })).toHaveAttribute("aria-current", "page");

  // The Scan button: a link a screen reader announces as "Snap your food". The Tab order follows the page order (nothing has a
  // positive tabindex), and the Scan button sits between Progress and Foods. WebKit's Tab skips links unless the system setting
  // says otherwise, so the order is read from the page, and the button is focused and opened with Enter.
  const scan = bar.getByRole("link", { name: "Snap your food" });
  await expect(scan).toBeVisible();
  const tabOrder = await page.evaluate(() => {
    const focusable = [...document.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [tabindex]")].filter(
      (el) => !el.hasAttribute("disabled") && el.tabIndex >= 0 && el.getClientRects().length > 0,
    );
    if (focusable.some((el) => el.tabIndex > 0)) return ["positive tabindex"];
    return focusable.filter((el) => el.closest("nav")).map((el) => el.getAttribute("aria-label") ?? el.textContent?.trim());
  });
  expect(tabOrder).toEqual(["Today", "Progress", "Snap your food", "Foods", "Profile"]);
  await scan.focus();
  await expect(scan).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/scan$/);
  await expect(page.getByRole("heading", { level: 1, name: "Snap your food" })).toBeVisible();
  expect(await smallTargets(page)).toEqual([]);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
  await page.getByRole("link", { name: "Cancel" }).click();
  await expect(page).toHaveURL(/\/today$/);

  for (const [name, path] of [["Today", "/today"], ["Progress", "/progress"], ["Foods", "/foods"], ["Profile", "/profile"]] as const) {
    await bar.getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(bar.getByRole("link", { name, exact: true })).toHaveAttribute("aria-current", "page");
    expect(await smallTargets(page), name).toEqual([]);
    expect(await sidewaysOverflow(page), name).toBeLessThanOrEqual(0);
  }
});

test("/preview is not served on a production build without the staging curtain", async ({ request }) => {
  expect((await request.get("/preview")).status()).toBe(404);
});

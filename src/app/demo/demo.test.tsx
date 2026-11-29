// CS-21: /demo shows the simulated example with no account and no database call. Every /demo screen is drawn here with the
// database client and the session client replaced by ones that fail when called.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup as html } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const called: string[] = [];
vi.mock("@/lib/db/admin", () => ({
  adminClient: () => {
    called.push("database");
    throw new Error("/demo must not call the database");
  },
}));
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => {
    called.push("session");
    throw new Error("/demo must not need a session");
  },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => {} }),
  usePathname: () => "/demo",
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const text = (markup: string) => markup.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

describe("/demo (CS-21)", () => {
  it("Today: the prototype's day, read-only", async () => {
    const { default: Page } = await import("./page");
    const markup = html(<Page />);
    expect(markup).toContain('aria-label="1030 kcal left"');
    expect(text(markup)).toContain("Daily limit 2220 kcal");
    expect(markup).not.toContain('aria-label="Remove');
    expect(markup).not.toContain('href="/scan"');
  });
  it("Progress: Now (est.) 81.8, Projected today 82.0, On plan, 38%; day links stay in /demo; no check-in box", async () => {
    const { default: Page } = await import("./progress/page");
    const markup = html(<Page />);
    const words = text(markup);
    expect(words).toContain("Now (est.) 81.8 kg");
    expect(words).toContain("Projected today 82.0 kg");
    expect(words).toContain("Difference On plan");
    expect(words).toContain("38% of the way");
    expect(words).toContain("5,995 kcal total deficit");
    expect(markup).toMatch(/href="\/demo\/progress\/day\/\d{4}-\d{2}-\d{2}"/);
    expect(markup).not.toContain("Today&#x27;s weight");
  });
  it("a day, Foods and Profile", async () => {
    const { demoToday } = await import("./data");
    const { today } = demoToday();
    const { default: Day } = await import("./progress/day/[date]/page");
    expect(text(html(await Day({ params: Promise.resolve({ date: today }) })))).toContain("Eaten 1,190 / 2,220 kcal");
    await expect(Day({ params: Promise.resolve({ date: "2099-01-01" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    const { default: Foods } = await import("./foods/page");
    expect(text(html(<Foods />))).toContain("My food list · 6 foods");
    const { default: Profile } = await import("./profile/page");
    const profile = text(html(<Profile />));
    expect(profile).toContain("You burn 2770 kcal/day");
    expect(profile).toContain("You are viewing a simulated example");
  });
  it("made no database or session call", () => {
    expect(called).toEqual([]);
  });
  it("nothing under /demo imports the database or sign-in", () => {
    const root = path.resolve(import.meta.dirname);
    const files = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const full = path.join(dir, name);
        return statSync(full).isDirectory() ? files(full) : /\.tsx?$/.test(name) && !/\.test\./.test(name) ? [full] : [];
      });
    const found = files(root).filter((f) => /from\s+["'](@\/lib\/db|@\/lib\/auth|@supabase)/.test(readFileSync(f, "utf8")));
    expect(found).toEqual([]);
  });
});

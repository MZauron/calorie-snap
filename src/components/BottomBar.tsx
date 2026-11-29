"use client";
// After MZauron/playdate src/components/BottomTabs.tsx @ eeb9dd8 (Calorie Snap's tabs and the raised Scan button).

import Link from "next/link";
import { usePathname } from "next/navigation";
import { enCA } from "@/lib/i18n/en-CA";
import { cx } from "./cx";

export type TabId = "today" | "progress" | "foods" | "profile";

export const TABS: readonly { id: TabId; href: string }[] = [
  { id: "today", href: "/today" },
  { id: "progress", href: "/progress" },
  { id: "foods", href: "/foods" },
  { id: "profile", href: "/profile" },
];

const ICONS: Record<TabId, React.ReactNode> = {
  today: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  progress: <path d="M3.5 18.5l5.5-6 4 3.5 7.5-8.5M15 7.5h5.5V13" />,
  foods: (
    <>
      <path d="M5 11h14a7 7 0 0 1-14 0z" />
      <path d="M9 7.5c0-1.5 1-2.5 2-3M13 7.5c0-1.5 1-2.5 2-3" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </>
  ),
};

/** Which tab a path belongs to (the day detail lives under Progress). `/demo` paths map to the same tabs. */
export function activeTab(pathname: string): TabId | null {
  const path = pathname === "/demo" ? "/today" : pathname.startsWith("/demo/") ? pathname.slice("/demo".length) : pathname;
  return TABS.find((t) => path === t.href || path.startsWith(`${t.href}/`))?.id ?? null;
}

/** The tab's address: in /demo (CS-21) the same screens live under /demo, with Today at /demo itself. */
const hrefIn = (href: string, demo: boolean) => (!demo ? href : href === "/today" ? "/demo" : `/demo${href}`);

function TabLink({ id, href, active }: { id: TabId; href: string; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cx(
        "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-primary",
        active ? "text-primary" : "text-muted",
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        {ICONS[id]}
      </svg>
      {enCA.tabs[id]}
    </Link>
  );
}

/**
 * The bar on every main screen (DESIGN.md "Screens"): Today, Progress, a raised round green Scan button in the middle, Foods,
 * Profile. The active tab is green. The Scan button is a link named "Snap your food", in the tab order between Progress and Foods.
 */
export function BottomBar({ demo = false }: { demo?: boolean }) {
  const active = activeTab(usePathname());
  return (
    <nav aria-label={enCA.tabs.label} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-md items-end gap-1 px-2 pt-1.5 pb-1.5">
        {TABS.slice(0, 2).map((tab) => (
          <TabLink key={tab.id} id={tab.id} href={hrefIn(tab.href, demo)} active={active === tab.id} />
        ))}
        <div className="flex flex-1 justify-center">
          <Link
            // In /demo there is no account to log to: the camera asks to sign in.
            href={demo ? "/sign-in" : "/scan"}
            aria-label={enCA.tabs.scan}
            className="-mt-7 flex size-16 items-center justify-center rounded-full bg-primary text-white ring-4 ring-page focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
              <circle cx="12" cy="12.5" r="3.5" />
            </svg>
          </Link>
        </div>
        {TABS.slice(2).map((tab) => (
          <TabLink key={tab.id} id={tab.id} href={hrefIn(tab.href, demo)} active={active === tab.id} />
        ))}
      </div>
    </nav>
  );
}

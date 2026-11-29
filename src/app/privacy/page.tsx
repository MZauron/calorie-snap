// From MZauron/playdate src/app/privacy/page.tsx @ eeb9dd8 (Calorie Snap's wording; the buttons are on Profile).
import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/supabase-server";
import { enCA } from "@/lib/i18n/en-CA";

const t = enCA.privacy;

export const metadata: Metadata = { title: `${t.title} · ${enCA.app.name}` };
export const dynamic = "force-dynamic";

// The privacy page (T22), signed in or not: linked from sign-in and Profile. Q11 default: the wording is for a private beta, behind
// the staging curtain like the rest; the owner reviews it, and a public launch needs a contact address and a PIPEDA review.
export default async function PrivacyPage() {
  const user = await getCurrentUser();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-5 pb-10 pt-10">
      <p className="font-title text-xl font-bold text-primary">{enCA.app.name}</p>
      <div className="flex flex-col gap-2">
        <h1 className="font-title text-title font-bold leading-tight tracking-tight">{t.title}</h1>
        <p className="text-muted">{t.intro}</p>
      </div>
      {t.sections.map((section) => (
        <section key={section.title} className="flex flex-col gap-2">
          <h2 className="font-title text-xl font-bold">{section.title}</h2>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            {section.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-label text-muted">{t.updated}</p>
      <Link href={user ? "/profile#your-data" : "/sign-in"} className="flex min-h-touch items-center justify-center font-semibold text-primary">
        {user ? t.backToProfile : t.backToSignIn}
      </Link>
    </main>
  );
}

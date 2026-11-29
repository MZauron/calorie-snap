import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/supabase-server";
import Link from "next/link";
import { enCA } from "@/lib/i18n/en-CA";
import { SignInForm } from "./SignInForm";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ deleted?: string | string[] }> }) {
  if (await getCurrentUser()) redirect("/today");
  const { deleted } = await searchParams;
  return (
    <>
      {deleted === "1" ? (
        <p role="status" className="mb-6 rounded-button bg-primary-tint p-3 text-primary">
          {enCA.yourData.deleted}
        </p>
      ) : null}
      <SignInForm />
      {/* Q22 default: someone not signed in can look around the simulated example too (CS-21). */}
      <Link
        href="/demo"
        className="mt-6 flex min-h-button items-center justify-center rounded-button border border-dashed border-muted px-4 text-center font-semibold text-ink"
      >
        {enCA.start.justLooking}
      </Link>
      <Link href="/privacy" className="mt-2 flex min-h-touch items-center justify-center font-semibold text-primary">
        {enCA.privacy.title}
      </Link>
    </>
  );
}

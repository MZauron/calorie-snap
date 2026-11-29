import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/supabase-server";
import Link from "next/link";
import { enCA } from "@/lib/i18n/en-CA";
import { SignInForm } from "./SignInForm";

export default async function SignInPage() {
  if (await getCurrentUser()) redirect("/today");
  return (
    <>
      <SignInForm />
      {/* Q22 default: someone not signed in can look around the simulated example too (CS-21). */}
      <Link
        href="/demo"
        className="mt-6 flex min-h-button items-center justify-center rounded-button border border-dashed border-muted px-4 text-center font-semibold text-ink"
      >
        {enCA.start.justLooking}
      </Link>
    </>
  );
}

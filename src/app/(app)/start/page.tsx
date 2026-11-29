import { requireUser } from "@/lib/auth/require-user";
import { getProfile } from "@/lib/db/profiles";
import { enCA } from "@/lib/i18n/en-CA";
import { StartForm } from "./StartForm";

// Start, shown once after the first sign-in. T07 builds the food list; T05 brings the eligibility line (CS-01).
export default async function StartPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  return (
    <>
      <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.start.title}</h1>
      <div className="rounded-card bg-card p-5 text-muted">{enCA.start.placeholder}</div>
      <StartForm confirmed={!!profile?.eligibleConfirmedAt} />
    </>
  );
}

import { requireUser } from "@/lib/auth/require-user";
import { Card } from "@/components/Card";
import { enCA } from "@/lib/i18n/en-CA";

// Placeholder until T08.
export default async function ProfilePage() {
  await requireUser();
  return (
    <>
      <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.profile.title}</h1>
      <Card className="text-muted">{enCA.profile.placeholder}</Card>
    </>
  );
}

import { requireUser } from "@/lib/auth/require-user";
import { Card } from "@/components/Card";
import { enCA } from "@/lib/i18n/en-CA";

// Placeholder until T09.
export default async function TodayPage() {
  await requireUser();
  return (
    <>
      <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.today.title}</h1>
      <Card className="text-muted">{enCA.today.placeholder}</Card>
    </>
  );
}

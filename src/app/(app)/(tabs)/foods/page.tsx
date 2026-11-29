import { requireUser } from "@/lib/auth/require-user";
import { Card } from "@/components/Card";
import { enCA } from "@/lib/i18n/en-CA";

// Placeholder until T19.
export default async function FoodsPage() {
  await requireUser();
  return (
    <>
      <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.foods.title}</h1>
      <Card className="text-muted">{enCA.foods.placeholder}</Card>
    </>
  );
}

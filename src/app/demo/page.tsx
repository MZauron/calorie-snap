import { ButtonLink } from "@/components/Button";
import { Card } from "@/components/Card";
import { enCA } from "@/lib/i18n/en-CA";

// The simulated example (CS-21), no account needed and outside the staging curtain. A placeholder until T20.
export default function DemoPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-5 pb-10 pt-10">
      <p className="w-fit rounded-chip bg-sample px-3 py-1 text-label font-semibold text-sample-text">{enCA.demo.title}</p>
      <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.app.name}</h1>
      <Card className="text-muted">{enCA.demo.placeholder}</Card>
      <ButtonLink href="/" fullWidth>
        {enCA.demo.back}
      </ButtonLink>
    </main>
  );
}

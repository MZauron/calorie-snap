import { ButtonLink } from "@/components/Button";
import { DarkScreen } from "@/components/DarkScreen";
import { requireUser } from "@/lib/auth/require-user";
import { enCA } from "@/lib/i18n/en-CA";

// Placeholder until T10 (Add it manually) and T11 (the camera).
export default async function ScanPage() {
  await requireUser();
  return (
    <DarkScreen>
      <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.scan.title}</h1>
      <p className="text-white/70">{enCA.scan.placeholder}</p>
      <ButtonLink href="/today" variant="secondary" fullWidth className="mt-auto">
        {enCA.scan.cancel}
      </ButtonLink>
    </DarkScreen>
  );
}

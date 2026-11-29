import { ButtonLink } from "@/components/Button";
import { Card } from "@/components/Card";
import { enCA } from "@/lib/i18n/en-CA";
import { DeleteAccount } from "./DeleteAccount";

const t = enCA.yourData;

/** Profile's last card (T22): Download my data, the privacy page and Delete my account. Also there while the example is showing. */
export function YourData({ demo, problem }: { demo: boolean; problem?: "wait" | "failed" }) {
  return (
    <Card id="your-data" className="flex flex-col gap-3">
      <h2 className="font-title text-xl font-bold">{t.title}</h2>
      <p className="text-muted">{demo ? t.textDemo : t.text}</p>
      {/* A plain link: the answer is a file, not a page. */}
      <a
        href="/api/my-data"
        className="inline-flex h-button w-full items-center justify-center rounded-button border border-line bg-card px-5 text-body font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {t.download}
      </a>
      {problem ? (
        <p role="alert" className="text-label text-over-text">
          {problem === "wait" ? t.downloadWait : t.downloadFailed}
        </p>
      ) : null}
      <ButtonLink href="/privacy" fullWidth>
        {t.privacy}
      </ButtonLink>
      <DeleteAccount />
    </Card>
  );
}

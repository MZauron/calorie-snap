import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BottomBar } from "@/components/BottomBar";
import { env } from "@/env";
import { enCA } from "@/lib/i18n/en-CA";
import { previewAllowed } from "./allowed";
import { Preview } from "./Preview";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// The components of T06 in one place (no account needed; the proxy still holds the curtain).
export default function PreviewPage() {
  if (!previewAllowed(env)) notFound();
  return (
    <>
      <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-5 pb-36 pt-10">
        <div>
          <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.preview.title}</h1>
          <p className="text-muted">{enCA.preview.note}</p>
        </div>
        <Preview />
      </main>
      <BottomBar />
    </>
  );
}

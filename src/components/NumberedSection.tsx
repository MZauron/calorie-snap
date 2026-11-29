/** A numbered section of Profile ("1 About you"): a green number badge, a title and a short line under it. */
export function NumberedSection({ number, title, subtitle, children }: { number: number; title: string; subtitle?: string; children?: React.ReactNode }) {
  const id = `section-${number}`;
  return (
    <section className="flex flex-col gap-4" aria-labelledby={id}>
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-[15px] font-bold text-white">
          {number}
        </span>
        <div>
          <h2 id={id} className="font-title text-xl font-bold leading-8">
            {title}
          </h2>
          {subtitle ? <p className="text-[15px] text-muted">{subtitle}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  lead,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  lead?: string;
}) {
  return (
    <div className="max-w-2xl">
      {eyebrow ? <p className="eyebrow mb-2 text-brand-strong">{eyebrow}</p> : null}
      <h2
        id={id}
        className="font-display text-2xl leading-[1.12] font-extrabold tracking-tight sm:text-3xl"
      >
        {title}
      </h2>
      {lead ? <p className="mt-3 text-lg text-ink-2">{lead}</p> : null}
    </div>
  );
}

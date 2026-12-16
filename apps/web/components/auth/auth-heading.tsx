import type { ReactNode } from "react";

export function AuthHeading({ title, sub }: { title: string; sub?: ReactNode }) {
  return (
    <div className="mb-7">
      <h1 className="font-display text-2xl leading-[1.12] font-extrabold tracking-tight text-ink sm:text-[28px]">
        {title}
      </h1>
      {sub ? <p className="mt-2 text-sm leading-relaxed text-ink-2 sm:text-base">{sub}</p> : null}
    </div>
  );
}

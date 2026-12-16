import type { ReactNode } from "react";
import { ArtImage, type ArtName } from "@/components/site/art-image";

/** Nothing here yet: a drawing, one line, and what to do about it. */
export function EmptyState({
  art,
  title,
  children,
}: {
  art: ArtName;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-card border border-dashed border-line-edge bg-surface px-6 py-9 text-center">
      <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-paper">
        <ArtImage name={art} className="h-14 w-auto" lazy />
      </div>
      <p className="mt-4 font-display text-lg font-extrabold text-ink">{title}</p>
      {children ? (
        <div className="mx-auto mt-1.5 max-w-xs text-sm text-ink-2">{children}</div>
      ) : null}
    </div>
  );
}

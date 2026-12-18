import type { ReactNode } from "react";
import { ArtImage, type ArtName } from "@/components/site/art-image";

export type Tone =
  | "whot"
  | "ludo"
  | "snakes"
  | "tictactoe"
  | "rps"
  | "chess"
  | "draughts"
  | "plots"
  | "football"
  | "sabi"
  | "jackpot"
  | "scum"
  | "bingo"
  | "mole"
  | "trophy";

/**
 * The top of an app page: a tinted, patterned tile with the title and a drawing. With no tone
 * it wears the Ankara repeat (Home); with one, that game's colour and pattern.
 */
export function PageBanner({
  title,
  sub,
  tone,
  art,
  artOnPhones = true,
  lead,
  children,
}: {
  title: ReactNode;
  sub?: ReactNode;
  tone?: Tone;
  art?: ArtName;
  /** Long titles (a username) need the width on phones. */
  artOnPhones?: boolean;
  /** Something before the title, like an avatar. */
  lead?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className={`${tone ? `tone-${tone}` : ""} tile relative overflow-hidden`}>
      <span aria-hidden="true" className={`block ${tone ? "h-1 bg-(--g)" : "strip"}`} />
      <div className="relative flex items-center justify-between gap-4 px-5 py-5 sm:px-6 sm:py-6">
        {lead ? <div className="shrink-0">{lead}</div> : null}
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl leading-[1.12] font-extrabold tracking-tight text-ink sm:text-3xl">
            {title}
          </h1>
          {sub ? <p className="mt-1 text-sm font-medium text-ink-2 sm:text-base">{sub}</p> : null}
          {children}
        </div>
        {art ? (
          <div
            className={`relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-[16px] border border-line/70 sm:size-20 ${tone ? "bg-(--g-soft)" : "bg-paper"} ${artOnPhones ? "" : "max-sm:hidden"}`}
          >
            {tone ? <span aria-hidden="true" className="pat absolute inset-0" /> : null}
            <ArtImage name={art} className="relative h-12 w-auto sm:h-14" />
          </div>
        ) : null}
      </div>
    </section>
  );
}

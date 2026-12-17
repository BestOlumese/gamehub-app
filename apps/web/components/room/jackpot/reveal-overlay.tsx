"use client";

import { PAIR_COLOURS, PAIR_NAMES, type JackpotReveal } from "@gamehub/engine/jackpot";
import type { SeatPublic } from "@gamehub/protocol";
import { Check, X } from "lucide-react";
import { seatName } from "../rps/names";
import { CardView } from "./card-view";

type Props = {
  reveal: JackpotReveal;
  seats: SeatPublic[];
  secondsLeft: number;
};

/** Dramatic Table-Slam Reveal showing the flipped hand(s), verdict, and score deltas. */
export function RevealOverlay({ reveal, seats, secondsLeft }: Props) {
  const banner =
    reveal.kind === "jackpot" || reveal.kind === "double_jackpot"
      ? "bg-brand text-white"
      : reveal.kind === "suspect_caught"
        ? "bg-(--g) text-white"
        : reveal.kind === "deadlock_reshuffle"
          ? "bg-ink text-white"
          : "bg-danger text-white";

  return (
    <div
      role="status"
      aria-live="assertive"
      className="jp-slam mx-auto w-full max-w-md overflow-hidden rounded-[22px] border border-line bg-surface shadow-lg"
    >
      <div className={`px-5 py-3.5 text-center ${banner}`}>
        <p className="font-display text-2xl leading-tight font-extrabold tracking-tight">
          {reveal.headline}
        </p>
        <p className="mt-0.5 text-xs font-semibold text-white/90">{reveal.detail}</p>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* Flipped hands */}
        {reveal.shownHands.length > 0 ? (
          <div className="space-y-3">
            {reveal.shownHands.map((sh) => (
              <div
                key={sh.seat}
                className="rounded-card border border-line bg-paper p-3 text-center"
              >
                <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-ink">{seatName(seats, sh.seat)}&apos;s hand</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${sh.hasFour ? "bg-brand-soft text-brand-strong" : "bg-danger-soft text-danger-strong"}`}
                  >
                    {sh.hasFour ? (
                      <>
                        <Check size={12} aria-hidden="true" /> 4 of a kind
                      </>
                    ) : (
                      <>
                        <X size={12} aria-hidden="true" /> No set
                      </>
                    )}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {sh.cards.map((cardId) => (
                    <CardView key={cardId} id={cardId} width={54} highlight={sh.hasFour} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {/* Score delta pills */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {reveal.scoreDeltas.map((delta, t) => {
            if (delta === 0) return null;
            const color = PAIR_COLOURS[t] ?? "#9E4B18";
            return (
              <span
                key={t}
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold"
                style={{
                  color,
                  borderColor: `${color}45`,
                  backgroundColor: `${color}14`,
                }}
              >
                {PAIR_NAMES[t] ?? `Pair ${t + 1}`} {delta > 0 ? `+${delta}` : delta}
              </span>
            );
          })}
        </div>

        <p className="text-center text-xs font-semibold text-ink-2 tabular-nums">
          {reveal.nextHuddle
            ? `Sign-swap huddle in ${Math.max(1, secondsLeft)} s…`
            : `Next deal in ${Math.max(1, secondsLeft)} s…`}
        </p>
      </div>
    </div>
  );
}

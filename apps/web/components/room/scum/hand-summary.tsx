"use client";

import { titleForPosition, type ScumHandSummary, type ScumRules } from "@gamehub/engine/scum";
import type { SeatPublic } from "@gamehub/protocol";
import { AlertTriangle, Crown, Flame } from "lucide-react";
import { seatName } from "../rps/names";

type Props = {
  summary: ScumHandSummary;
  rules: ScumRules;
  seats: SeatPublic[];
  scores: number[];
  secondsLeft: number;
};

/** Intermission hierarchy ladder shown for ~3.6 s between hands. */
export function HandSummary({ summary, rules, seats, scores, secondsLeft }: Props) {
  const n = summary.order.length;
  const masterSeat = summary.order[0] ?? 0;

  return (
    <div
      role="status"
      aria-live="polite"
      className="scum-play mx-auto w-full max-w-md overflow-hidden rounded-[22px] border border-line bg-surface shadow-lg"
    >
      <div className="bg-(--g) px-5 py-3.5 text-center text-white">
        <p className="flex items-center justify-center gap-1.5 text-xs font-bold text-accent">
          <Crown size={14} fill="currentColor" aria-hidden="true" /> Hand {summary.hand} complete
        </p>
        <p className="mt-0.5 font-display text-xl font-extrabold tracking-tight">
          {seatName(seats, masterSeat)} claims {titleForPosition(0, n, rules.titlePack)}!
        </p>
      </div>

      <div className="space-y-3 p-4">
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-paper text-sm">
          {summary.order.map((seat, pos) => {
            const title = titleForPosition(pos, n, rules.titlePack);
            const pts = summary.pointsAwarded[seat] ?? 0;
            const fouled = summary.foulSeats.includes(seat);
            const streaked = summary.streakSeat === seat;
            return (
              <li key={seat} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-full font-display text-xs font-extrabold ${
                      pos === 0
                        ? "bg-accent text-ink"
                        : pos === n - 1
                          ? "bg-surface-2 text-ink-2"
                          : "bg-surface text-ink"
                    }`}
                  >
                    {pos + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-bold text-ink">{seatName(seats, seat)}</p>
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-2">
                      <span>{title}</span>
                      {fouled ? (
                        <span className="inline-flex items-center gap-0.5 text-danger-strong">
                          <AlertTriangle size={11} aria-hidden="true" /> Power foul
                        </span>
                      ) : null}
                      {streaked ? (
                        <span className="inline-flex items-center gap-0.5 text-brand-strong">
                          <Flame size={11} aria-hidden="true" /> +1 Throne streak
                        </span>
                      ) : null}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <span className="block font-display text-sm font-extrabold text-brand-strong">
                    +{pts}
                  </span>
                  <span className="block text-[11px] font-semibold text-ink-2">
                    {scores[seat] ?? 0} total
                  </span>
                </div>
              </li>
            );
          })}
        </ul>

        <p className="text-center text-xs font-semibold text-ink-2 tabular-nums">
          Next hand in {Math.max(1, secondsLeft)} s…
        </p>
      </div>
    </div>
  );
}

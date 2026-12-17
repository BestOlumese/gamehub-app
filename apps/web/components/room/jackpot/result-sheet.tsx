"use client";

import {
  JACKPOT_LETTERS,
  PAIR_COLOURS,
  PAIR_NAMES,
  teamOf,
  teamSeats,
  type JackpotRules,
  type JackpotView,
} from "@gamehub/engine/jackpot";
import { Button, buttonClasses } from "@gamehub/ui/forms/button";
import { Eye, Sparkles, Trophy } from "lucide-react";
import Link from "next/link";
import type { Snapshot } from "@/lib/room/store";
import { RematchLabel } from "../rematch-label";
import { ResultShell } from "../result-shell";
import { seatName } from "../rps/names";

type Props = {
  snap: Snapshot;
  view: JackpotView;
  rules: JackpotRules;
  onRematch: () => void;
};

/** End-of-match summary card with J-A-C-K-P-O-T standings and table awards. */
export function ResultSheet({ snap, view, rules, onRematch }: Props) {
  const places = view.places ?? [];
  const winSeats = places[0] ?? [0];
  const winTeam = teamOf(winSeats[0] ?? 0, view.players);
  const myTeam = view.myTeam;
  const iWon = myTeam !== null && myTeam === winTeam;
  const isTie = winSeats.length > 2;

  const [ws1, ws2] = teamSeats(winTeam, view.players);
  const title = isTie
    ? "Shared crown!"
    : iWon
      ? "Jackpot! Your pair won!"
      : `${PAIR_NAMES[winTeam] ?? "Pair"} wins!`;
  const sub = isTie
    ? "Multiple pairs tied at the top"
    : `${seatName(snap.seats, ws1)} & ${seatName(snap.seats, ws2)}`;

  // Fun awards from stats
  const bestBy = (pick: (st: JackpotView["stats"][number]) => number) => {
    let bestSeat = -1;
    let bestVal = 0;
    view.stats.forEach((st, i) => {
      const v = pick(st);
      if (v > bestVal) {
        bestVal = v;
        bestSeat = i;
      }
    });
    return bestSeat >= 0 ? { seat: bestSeat, val: bestVal } : null;
  };
  const sharpEyes = bestBy((st) => st.catches);
  const smoothOp = bestBy((st) => st.jackpots);
  const bluffer = bestBy((st) => st.bluffs);

  const orderedTeams = Array.from({ length: view.pairs }, (_, t) => t).sort(
    (a, b) => (view.scores[b] ?? 0) - (view.scores[a] ?? 0),
  );

  return (
    <ResultShell
      game="jackpot"
      labelId="jackpot-result-h"
      title={title}
      sub={sub}
      winner={isTie ? null : (winSeats[0] ?? 0)}
      places={places}
      seats={snap.seats}
    >
      <div className="mt-4 space-y-4">
        {/* Final pair scores */}
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-paper">
          {orderedTeams.map((t) => {
            const [s1, s2] = teamSeats(t, view.players);
            const score = view.scores[t] ?? 0;
            const color = PAIR_COLOURS[t] ?? "#9E4B18";
            const mine = t === myTeam;
            return (
              <li
                key={t}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm ${mine ? "bg-(--g-soft)/65" : ""}`}
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-bold text-ink">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                    {PAIR_NAMES[t] ?? `Pair ${t + 1}`}
                    {mine ? <span className="text-xs text-(--g)">(You)</span> : null}
                  </p>
                  <p className="truncate text-xs text-ink-2">
                    {seatName(snap.seats, s1)} &amp; {seatName(snap.seats, s2)}
                  </p>
                </div>
                {rules.targetScore === 7 ? (
                  <div className="flex gap-0.5 font-display text-xs font-extrabold">
                    {JACKPOT_LETTERS.map((ch, idx) => (
                      <span
                        key={ch}
                        className={`grid size-5 place-items-center rounded-[5px] border ${idx < score ? "border-transparent text-white" : "border-line bg-surface text-ink-3"}`}
                        style={idx < score ? { backgroundColor: color } : undefined}
                      >
                        {ch}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="font-display text-base font-extrabold text-ink tabular-nums">
                    {score} / {rules.targetScore}
                  </span>
                )}
              </li>
            );
          })}
        </ul>

        {/* Table awards */}
        {sharpEyes || smoothOp || bluffer ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {smoothOp ? (
              <div className="rounded-control border border-line bg-surface px-3 py-2 text-xs">
                <p className="flex items-center gap-1 font-bold text-(--g)">
                  <Trophy size={12} aria-hidden="true" /> Smooth Operator
                </p>
                <p className="mt-0.5 truncate font-semibold text-ink">
                  {seatName(snap.seats, smoothOp.seat)} ({smoothOp.val})
                </p>
              </div>
            ) : null}
            {sharpEyes ? (
              <div className="rounded-control border border-line bg-surface px-3 py-2 text-xs">
                <p className="flex items-center gap-1 font-bold text-brand-strong">
                  <Eye size={12} aria-hidden="true" /> Sharpest Eyes
                </p>
                <p className="mt-0.5 truncate font-semibold text-ink">
                  {seatName(snap.seats, sharpEyes.seat)} ({sharpEyes.val})
                </p>
              </div>
            ) : null}
            {bluffer ? (
              <div className="rounded-control border border-line bg-surface px-3 py-2 text-xs">
                <p className="flex items-center gap-1 font-bold text-ink-2">
                  <Sparkles size={12} aria-hidden="true" /> Master Bluffer
                </p>
                <p className="mt-0.5 truncate font-semibold text-ink">
                  {seatName(snap.seats, bluffer.seat)} ({bluffer.val})
                </p>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="flex gap-3 pt-1">
          <Link href="/home" className={buttonClasses("secondary", "lg", "flex-1")}>
            Home
          </Link>
          {snap.you !== "spectator" ? (
            <Button className="flex-1" size="lg" onClick={onRematch}>
              <RematchLabel />
            </Button>
          ) : null}
        </div>
      </div>
    </ResultShell>
  );
}

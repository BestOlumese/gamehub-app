"use client";

import { titleForPosition, type ScumRules, type ScumView } from "@gamehub/engine/scum";
import { Button, buttonClasses } from "@gamehub/ui/forms/button";
import { Crown, Flame, RefreshCw } from "lucide-react";
import Link from "next/link";
import type { Snapshot } from "@/lib/room/store";
import { RematchLabel } from "../rematch-label";
import { ResultShell } from "../result-shell";
import { seatName } from "../rps/names";

type Props = {
  snap: Snapshot;
  view: ScumView;
  rules: ScumRules;
  onRematch: () => void;
};

/** Final Master & Scum podium, points table, and awards. */
export function ResultSheet({ snap, view, rules, onRematch }: Props) {
  const places = view.places ?? [];
  const topSeats = places[0] ?? [0];
  const winnerSeat = topSeats[0] ?? 0;
  const isTie = topSeats.length > 1;
  const iWon = view.you !== null && topSeats.includes(view.you);
  const masterTitle = titleForPosition(0, view.players, rules.titlePack);

  const title = isTie
    ? "Shared throne!"
    : iWon
      ? `You rule as ${masterTitle}!`
      : `${seatName(snap.seats, winnerSeat)} wins!`;
  const sub =
    rules.matchMode === "points"
      ? `${view.hand} hands · ${view.scores[winnerSeat] ?? 0} pts`
      : `First to ${rules.masterTarget}× ${masterTitle}`;

  const bestBy = (pick: (st: ScumView["stats"][number]) => number) => {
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

  const ironThrone = bestBy((st) => st.masterCount);
  const bombSquad = bestBy((st) => st.burns + st.bombsPlayed);
  const revStar = bestBy((st) => st.revolutions);

  const ordered = places.flat();

  return (
    <ResultShell
      game="scum"
      labelId="scum-result-h"
      title={title}
      sub={sub}
      winner={isTie ? null : winnerSeat}
      places={places}
      seats={snap.seats}
    >
      <div className="mt-4 space-y-4">
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-paper text-sm">
          {ordered.map((seat, idx) => {
            const st = view.stats[seat];
            const mine = seat === view.you;
            return (
              <li
                key={seat}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 ${mine ? "bg-(--g-soft)/75" : ""}`}
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate font-bold text-ink">
                    <span className="text-xs text-ink-2 tabular-nums">#{idx + 1}</span>
                    {seatName(snap.seats, seat)}
                    {mine ? <span className="text-xs text-(--g)">(You)</span> : null}
                  </p>
                  <p className="text-xs text-ink-2">
                    {st?.masterCount ?? 0}× {masterTitle} · {st?.scumCount ?? 0}× Scum
                  </p>
                </div>
                <span className="font-display text-base font-extrabold text-ink tabular-nums">
                  {view.scores[seat] ?? 0} pts
                </span>
              </li>
            );
          })}
        </ul>

        {ironThrone || bombSquad || revStar ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {ironThrone ? (
              <div className="rounded-control border border-line bg-surface px-3 py-2 text-xs">
                <p className="flex items-center gap-1 font-bold text-(--g)">
                  <Crown size={12} className="text-accent" aria-hidden="true" /> Iron Throne
                </p>
                <p className="mt-0.5 truncate font-semibold text-ink">
                  {seatName(snap.seats, ironThrone.seat)} ({ironThrone.val}×)
                </p>
              </div>
            ) : null}
            {bombSquad ? (
              <div className="rounded-control border border-line bg-surface px-3 py-2 text-xs">
                <p className="flex items-center gap-1 font-bold text-brand-strong">
                  <Flame size={12} aria-hidden="true" /> Clean Sweep
                </p>
                <p className="mt-0.5 truncate font-semibold text-ink">
                  {seatName(snap.seats, bombSquad.seat)} ({bombSquad.val})
                </p>
              </div>
            ) : null}
            {revStar ? (
              <div className="rounded-control border border-line bg-surface px-3 py-2 text-xs">
                <p className="flex items-center gap-1 font-bold text-ink-2">
                  <RefreshCw size={12} aria-hidden="true" /> Revolutionary
                </p>
                <p className="mt-0.5 truncate font-semibold text-ink">
                  {seatName(snap.seats, revStar.seat)} ({revStar.val})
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

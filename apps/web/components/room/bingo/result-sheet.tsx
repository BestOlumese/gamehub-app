"use client";

import {
  MATCH_SERIES_LETTERS,
  winsNeededFor,
  type BingoRules,
  type BingoView,
} from "@gamehub/engine/bingo";
import { Button, buttonClasses } from "@gamehub/ui/forms/button";
import { Sparkles, Trophy } from "lucide-react";
import Link from "next/link";
import type { Snapshot } from "@/lib/room/store";
import { RematchLabel } from "../rematch-label";
import { ResultShell } from "../result-shell";
import { seatName } from "../rps/names";
import type { BiroInk } from "./ink";
import { ShowPapers } from "./show-papers";

type Props = {
  snap: Snapshot;
  view: BingoView;
  rules: BingoRules;
  ink: BiroInk;
  onRematch: () => void;
};

/** Final Bingo podium, match stats, and full "Show Papers!" sheet auditor. */
export function ResultSheet({ snap, view, rules, ink, onRematch }: Props) {
  const winners = view.matchWinners;
  const winnerSeat = winners[0] ?? 0;
  const isTie = winners.length > 1;
  const iWon = snap.you !== "spectator" && winners.includes(snap.you);
  const targetWins = winsNeededFor(rules.matchMode);

  const title = isTie
    ? "Shared BINGO!"
    : iWon
      ? "BINGO! You win!"
      : `${seatName(snap.seats, winnerSeat)} shouted BINGO!`;

  const sub =
    rules.matchMode === "single"
      ? `${view.gridSize}×${view.gridSize} sheet · ${view.called.length} numbers called`
      : rules.matchMode === "spell_bingo"
        ? `Spelled B-I-N-G-O (${targetWins} round wins) across ${view.round} rounds`
        : `${view.round} ${view.round === 1 ? "round" : "rounds"} played · first to ${targetWins}`;

  // Order standings by match winner, round wins, then total lines completed.
  const ordered = [...view.players].sort((a, b) => {
    const aw = winners.includes(a.seat) ? 1 : 0;
    const bw = winners.includes(b.seat) ? 1 : 0;
    return bw - aw || b.roundWins - a.roundWins || b.totalLines - a.totalLines || a.seat - b.seat;
  });

  const places: number[][] = [];
  for (const p of ordered) {
    const prev = places.at(-1);
    const prevPlayer = prev ? ordered.find((x) => x.seat === prev[0]) : null;
    if (
      prev &&
      prevPlayer &&
      winners.includes(prevPlayer.seat) === winners.includes(p.seat) &&
      prevPlayer.roundWins === p.roundWins &&
      prevPlayer.totalLines === p.totalLines
    ) {
      prev.push(p.seat);
    } else {
      places.push([p.seat]);
    }
  }

  const bestDouble = ordered.reduce<(typeof ordered)[number] | null>(
    (best, p) => (p.doubleStrikes > (best?.doubleStrikes ?? 0) ? p : best),
    null,
  );

  return (
    <ResultShell
      game="bingo"
      labelId="bingo-result-h"
      title={title}
      sub={sub}
      winner={isTie ? null : winnerSeat}
      places={places}
      seats={snap.seats}
    >
      <div className="mt-4 space-y-5">
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-paper text-sm">
          {ordered.map((p, idx) => {
            const mine = p.seat === snap.you;
            return (
              <li
                key={p.seat}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 ${mine ? "bg-(--g-soft)/75" : ""}`}
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate font-bold text-ink">
                    <span className="text-xs text-ink-2 tabular-nums">#{idx + 1}</span>
                    {seatName(snap.seats, p.seat)}
                    {mine ? <span className="text-xs text-(--g)">(You)</span> : null}
                  </p>
                  <p className="text-xs text-ink-2">
                    {p.totalLines} {p.totalLines === 1 ? "line" : "lines"} completed
                    {p.doubleStrikes > 0 ? ` · ${p.doubleStrikes}× double strike` : ""}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  {rules.matchMode === "spell_bingo" ? (
                    <span className="inline-flex gap-0.5 font-display text-xs font-extrabold">
                      {MATCH_SERIES_LETTERS.map((ch, li) => (
                        <span
                          key={ch}
                          className={`grid size-5 place-items-center rounded border ${
                            li < p.roundWins
                              ? "border-(--g) bg-(--g) text-white"
                              : "border-line bg-surface text-ink-3"
                          }`}
                        >
                          {ch}
                        </span>
                      ))}
                    </span>
                  ) : rules.matchMode !== "single" ? (
                    <span className="inline-flex items-center gap-1 font-display text-sm font-extrabold text-ink tabular-nums">
                      <Trophy size={13} className="text-accent" aria-hidden="true" />
                      {p.roundWins} {p.roundWins === 1 ? "win" : "wins"}
                    </span>
                  ) : (
                    <span className="font-display text-sm font-extrabold text-ink tabular-nums">
                      {p.totalLines} lines
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {bestDouble && bestDouble.doubleStrikes > 0 ? (
          <div className="flex items-center justify-between rounded-control border border-line bg-surface px-3.5 py-2 text-xs">
            <span className="flex items-center gap-1.5 font-bold text-(--g)">
              <Sparkles size={13} aria-hidden="true" /> Intersection Sharp-Eye
            </span>
            <span className="font-semibold text-ink">
              {seatName(snap.seats, bestDouble.seat)} ({bestDouble.doubleStrikes}× double strike)
            </span>
          </div>
        ) : null}

        {view.lastRound ? (
          <div className="border-t border-line pt-4">
            <ShowPapers
              summary={view.lastRound}
              seats={snap.seats}
              you={snap.you}
              gridSize={view.gridSize}
              targetLines={view.targetLines}
              ink={ink}
            />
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

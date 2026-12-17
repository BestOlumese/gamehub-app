"use client";

import type {
  BingoGridSize,
  BingoRoundSummary,
  BingoTargetLines,
  BingoWinReason,
} from "@gamehub/engine/bingo";
import type { SeatPublic } from "@gamehub/protocol";
import { Award, CheckCircle2, Eye } from "lucide-react";
import { useState } from "react";
import { seatName } from "../rps/names";
import type { BiroInk } from "./ink";
import { PaperSheet } from "./paper-sheet";

type Props = {
  summary: BingoRoundSummary;
  seats: SeatPublic[];
  you: number | "spectator";
  gridSize: BingoGridSize;
  targetLines: BingoTargetLines;
  ink: BiroInk;
  /** Optional intermission countdown in multi-round matches. */
  nextRoundSeconds?: number | null;
};

function reasonCopy(reason: BingoWinReason): string {
  switch (reason) {
    case "lines":
      return "Won tiebreak on most completed lines";
    case "caller":
      return "Won tiebreak as caller — Na my number!";
    case "sudden_death":
      return "Won in Sudden Death tiebreak";
    case "shout_race":
      return "Won the BINGO! shout race";
    case "shared":
      return "Exact tie — shared round win";
    default:
      return "Completed target lines first";
  }
}

/**
 * Authentic "Show Papers!" sheet reveal: lets everyone flip through all players'
 * final exercise-book grids, audit completed lines, and see who was 1 box away.
 */
export function ShowPapers({
  summary,
  seats,
  you,
  gridSize,
  targetLines,
  ink,
  nextRoundSeconds = null,
}: Props) {
  const defaultSeat = summary.winners[0] ?? 0;
  const [activeSeat, setActiveSeat] = useState<number>(defaultSeat);
  const sheet = summary.sheets.find((x) => x.seat === activeSeat) ?? summary.sheets[0];
  const calledSet = new Set(summary.called);

  const winnerNames = summary.winners.map((w) => seatName(seats, w)).join(" & ");

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line bg-surface-2/75 px-3.5 py-2.5 text-sm">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-bold text-ink">
            <Award size={15} className="shrink-0 text-accent" aria-hidden="true" />
            <span className="truncate">
              Round {summary.round}: {winnerNames} shouted BINGO!
            </span>
          </p>
          <p className="text-xs text-ink-2">
            {reasonCopy(summary.reason)}
            {summary.winningNumber !== null ? ` · Winning call #${summary.winningNumber}` : ""}
            {` · ${summary.callsCount} calls`}
          </p>
        </div>
        {nextRoundSeconds !== null ? (
          <span className="shrink-0 rounded-full bg-(--g-soft) px-2.5 py-1 text-xs font-extrabold text-(--g) tabular-nums">
            Next round in {nextRoundSeconds} s
          </span>
        ) : null}
      </div>

      {/* Player sheet switcher tabs */}
      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 px-0.5 text-xs font-bold tracking-wide text-ink-2 uppercase">
          <Eye size={13} aria-hidden="true" /> Show Papers — Tap a player to inspect
        </p>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Player papers">
          {summary.sheets.map((sh) => {
            const selected = sh.seat === sheet?.seat;
            const isMe = sh.seat === you;
            return (
              <button
                key={sh.seat}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveSeat(sh.seat)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                  selected
                    ? "border-(--g) bg-(--g) text-white shadow-sm"
                    : "border-line bg-surface text-ink hover:bg-surface-2"
                }`}
              >
                {sh.winner ? <CheckCircle2 size={13} aria-hidden="true" /> : null}
                <span>
                  {seatName(seats, sh.seat)}
                  {isMe ? " (You)" : ""}
                </span>
                <span className={`tabular-nums ${selected ? "text-white/85" : "text-ink-2"}`}>
                  {sh.completedLines.length}L
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {sheet ? (
        <div className="mx-auto max-w-[340px] space-y-2">
          <PaperSheet
            gridSize={gridSize}
            board={sheet.board}
            calledSet={calledSet}
            completedLines={sheet.completedLines}
            targetLines={targetLines}
            ink={ink}
            lastCalledNumber={summary.winningNumber}
            compact
            caption={`${seatName(seats, sheet.seat)}'s sheet · ${sheet.completedLines.length} ${sheet.completedLines.length === 1 ? "line" : "lines"}`}
            stamp={sheet.winner ? "BINGO!" : null}
          />
          {!sheet.winner && sheet.oneAwayNumbers.length > 0 ? (
            <p className="text-center text-xs font-semibold text-ink-2">
              So close! Needed{" "}
              <span className="font-extrabold text-ink">
                {sheet.oneAwayNumbers.slice(0, 4).join(", ")}
              </span>{" "}
              for another line.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

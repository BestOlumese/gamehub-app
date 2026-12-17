"use client";

import { Button } from "@gamehub/ui/forms/button";
import { Check, Eraser, Shuffle, Sparkles, Undo2 } from "lucide-react";

type Props = {
  maxNumber: number;
  isFillMode: boolean;
  nextWriteNumber: number;
  filledCount: number;
  selectedIndex: number | null;
  locked: boolean;
  readyCount: number;
  totalPlayers: number;
  secondsLeft: number | null;
  onShuffle: () => void;
  onStartBlank: () => void;
  onAutoFillRest: () => void;
  onUndoWrite: () => void;
  onLock: () => void;
};

/** Local sheet prep controls — zero WebSocket writes until the player hits Lock Sheet. */
export function PrepPanel({
  maxNumber,
  isFillMode,
  nextWriteNumber,
  filledCount,
  selectedIndex,
  locked,
  readyCount,
  totalPlayers,
  secondsLeft,
  onShuffle,
  onStartBlank,
  onAutoFillRest,
  onUndoWrite,
  onLock,
}: Props) {
  const canLock = !locked && filledCount === maxNumber;

  if (locked) {
    return (
      <div className="tile flex items-center justify-between gap-3 px-4 py-3.5 text-sm">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-strong">
            <Check size={16} aria-hidden="true" />
          </span>
          <div>
            <p className="font-bold text-ink">Sheet locked</p>
            <p className="text-xs text-ink-2">
              Waiting for {totalPlayers - readyCount}{" "}
              {totalPlayers - readyCount === 1 ? "player" : "players"}… ({readyCount}/{totalPlayers}{" "}
              ready)
            </p>
          </div>
        </div>
        {secondsLeft !== null ? (
          <span className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-xs font-bold text-ink-2 tabular-nums">
            {secondsLeft} s
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className="tile space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-ink">
            {isFillMode
              ? nextWriteNumber <= maxNumber
                ? `Tap a blank box to write ${nextWriteNumber}`
                : "All numbers placed — lock your sheet!"
              : selectedIndex !== null
                ? "Tap another box to swap numbers"
                : "Arrange your hidden sheet"}
          </p>
          <p className="text-xs text-ink-2">
            {isFillMode
              ? `${filledCount} of ${maxNumber} written · Tap Undo or Auto-fill any time.`
              : "Tap two boxes to swap, Shuffle for a fresh sheet, or Clear to write 1→" +
                maxNumber +
                "."}
          </p>
        </div>
        {secondsLeft !== null ? (
          <span className="shrink-0 rounded-full border border-line bg-surface-2 px-2.5 py-1 text-xs font-extrabold text-ink tabular-nums">
            {secondsLeft} s
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="md" className="px-3" onClick={onShuffle}>
          <Shuffle size={15} aria-hidden="true" /> Shuffle
        </Button>
        {isFillMode ? (
          <>
            <Button
              variant="secondary"
              size="md"
              className="px-3"
              disabled={filledCount === 0}
              onClick={onUndoWrite}
            >
              <Undo2 size={15} aria-hidden="true" /> Undo
            </Button>
            {filledCount < maxNumber ? (
              <Button variant="secondary" size="md" className="px-3" onClick={onAutoFillRest}>
                <Sparkles size={15} aria-hidden="true" /> Auto-fill rest
              </Button>
            ) : null}
          </>
        ) : (
          <Button variant="secondary" size="md" className="px-3" onClick={onStartBlank}>
            <Eraser size={15} aria-hidden="true" /> Clear &amp; write 1–{maxNumber}
          </Button>
        )}
      </div>

      <Button block size="lg" disabled={!canLock} onClick={onLock}>
        <Check size={17} aria-hidden="true" /> Lock sheet — Ready!
      </Button>
    </div>
  );
}

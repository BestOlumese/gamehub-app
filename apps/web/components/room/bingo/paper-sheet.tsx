"use client";

import {
  headerLettersFor,
  type BingoGridSize,
  type BingoLine,
  type BingoTargetLines,
} from "@gamehub/engine/bingo";
import { Star } from "lucide-react";
import type { BiroInk } from "./ink";

type Props = {
  gridSize: BingoGridSize;
  /** Length N*N; 0 = free center ★, -1 = blank cell during manual prep fill. */
  board: readonly number[];
  calledSet: ReadonlySet<number>;
  completedLines: readonly BingoLine[];
  targetLines: BingoTargetLines;
  ink: BiroInk;
  /** Number most recently called (gets ink-stamp highlight). */
  lastCalledNumber?: number | null;
  /** Numbers 1 cell away from finishing a line (subtle corner dot on your live sheet). */
  oneAwaySet?: ReadonlySet<number>;
  /** Interactive cell click (play calling OR prep swap/fill). */
  onCellClick?: (cellIndex: number, value: number) => void;
  /** Whether clicking uncalled cells is currently allowed. */
  interactive?: boolean;
  /** Highlighted cell index during prep swap mode. */
  selectedIndex?: number | null;
  /** Compact variant for "Show Papers!" reveal drawer. */
  compact?: boolean;
  /** Optional header caption above the grid (e.g. player's name in Show Papers). */
  caption?: string;
  /** Optional stamp text popped above grid (e.g. "DOUBLE STRIKE! +2"). */
  stamp?: string | null;
};

/** Compute SVG line endpoints (x1, y1, x2, y2) in 0..N*100 space for a completed line. */
function lineCoords(line: BingoLine, n: number): [number, number, number, number] {
  const first = line.cells[0] ?? 0;
  const last = line.cells[line.cells.length - 1] ?? 0;
  const r1 = Math.floor(first / n);
  const c1 = first % n;
  const r2 = Math.floor(last / n);
  const c2 = last % n;
  const x1 = c1 * 100 + 50;
  const y1 = r1 * 100 + 50;
  const x2 = c2 * 100 + 50;
  const y2 = r2 * 100 + 50;
  // Slightly extend line ends so biro stroke cleanly traverses outer boxes.
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const pad = 26;
  return [
    x1 - (dx / len) * pad,
    y1 - (dy / len) * pad,
    x2 + (dx / len) * pad,
    y2 + (dy / len) * pad,
  ];
}

/**
 * Tactile Nigerian exercise-book & Bic biro Bingo sheet.
 * Renders the B-I-N-G-O header, N×N ruled paper grid, biro cell slashes, and animated line strikes.
 */
export function PaperSheet({
  gridSize,
  board,
  calledSet,
  completedLines,
  targetLines,
  ink,
  lastCalledNumber = null,
  oneAwaySet,
  onCellClick,
  interactive = false,
  selectedIndex = null,
  compact = false,
  caption,
  stamp,
}: Props) {
  const letters = headerLettersFor(targetLines);
  const totalCells = gridSize * gridSize;
  const completedCount = completedLines.length;
  const markedCount = board.reduce(
    (acc, v) => acc + (v === 0 || (v > 0 && calledSet.has(v)) ? 1 : 0),
    0,
  );

  const lineCellSet = new Set<number>();
  for (const line of completedLines) {
    for (const idx of line.cells) lineCellSet.add(idx);
  }

  const fontSizeClass =
    gridSize === 7
      ? compact
        ? "text-[11px]"
        : "text-xs sm:text-sm"
      : gridSize === 6
        ? compact
          ? "text-xs"
          : "text-sm sm:text-base"
        : compact
          ? "text-sm"
          : "text-base sm:text-xl";

  return (
    <div
      className={`bingo-paper relative overflow-hidden rounded-[20px] border border-line shadow-md ${compact ? "p-3 pl-5" : "p-3.5 pl-6 sm:p-5 sm:pl-8"}`}
    >
      {/* Classic exercise-book vertical red margin stripe */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 border-r border-danger/25 ${compact ? "left-3" : "left-4 sm:left-5.5"}`}
      />

      {/* Optional sheet caption & celebration stamp (inline above B-I-N-G-O, never overlapping) */}
      {caption || stamp ? (
        <div className="relative mb-2.5 flex items-center justify-between gap-2">
          {caption ? (
            <p className="truncate text-xs font-bold tracking-wide text-ink-2 uppercase">
              {caption}
            </p>
          ) : (
            <span />
          )}
          {stamp ? (
            <span
              role="status"
              className="bingo-stamp shrink-0 rounded-full border-2 px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide uppercase shadow-sm"
              style={{
                borderColor: ink.stroke,
                color: ink.stroke,
                backgroundColor: ink.soft,
              }}
            >
              {stamp}
            </span>
          ) : null}
        </div>
      ) : null}

      {/* B-I-N-G-O letter header (or Full House counter) */}
      <div
        className={`relative flex items-center justify-between gap-2 ${compact ? "mb-2.5" : "mb-3.5"}`}
      >
        {targetLines === "full_house" ? (
          <div className="flex w-full items-center justify-between rounded-control border border-line bg-surface/90 px-3 py-1.5 text-xs font-extrabold tracking-wide text-ink uppercase">
            <span>Full House</span>
            <span className="tabular-nums" style={{ color: ink.stroke }}>
              {markedCount} / {totalCells}
            </span>
          </div>
        ) : (
          <div
            className="grid w-full gap-1.5"
            style={{ gridTemplateColumns: `repeat(${letters.length}, minmax(0, 1fr))` }}
            aria-label={`Bingo progress: ${Math.min(completedCount, letters.length)} of ${letters.length} lines`}
          >
            {letters.map((ch, idx) => {
              const struck = idx < completedCount;
              return (
                <div
                  key={`${ch}-${idx}`}
                  className={`relative flex items-center justify-center overflow-hidden rounded-[10px] border font-display font-extrabold transition-colors ${compact ? "h-8 text-sm" : "h-10 text-lg sm:h-11 sm:text-xl"}`}
                  style={{
                    borderColor: struck ? ink.stroke : "var(--color-line-edge)",
                    backgroundColor: struck ? ink.soft : "rgba(255,255,255,0.88)",
                    color: struck ? ink.stroke : "var(--color-ink-3)",
                  }}
                >
                  <span className={struck ? "opacity-90" : ""}>{ch}</span>
                  {struck ? (
                    <svg
                      viewBox="0 0 40 40"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      <path
                        d="M5 35 L35 5"
                        pathLength={100}
                        stroke={ink.stroke}
                        strokeWidth="4.2"
                        strokeLinecap="round"
                        className="bingo-slash"
                      />
                    </svg>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* N×N Grid + SVG completed-line biro strokes overlay */}
      <div className="relative">
        <div
          className={`grid overflow-hidden rounded-[12px] border-2 border-ink/20 bg-surface/95 shadow-sm`}
          style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
        >
          {board.map((val, idx) => {
            const isFree = val === 0;
            const isBlank = val < 0;
            const isMarked = isFree || (val > 0 && calledSet.has(val));
            const isJustCalled = val > 0 && val === lastCalledNumber;
            const inWinningLine = lineCellSet.has(idx);
            const isSelected = selectedIndex === idx;
            const isOneAway = !isMarked && val > 0 && !!oneAwaySet?.has(val);
            const canClick =
              interactive && !!onCellClick && (isBlank || !isMarked || selectedIndex !== null);

            return (
              <button
                key={idx}
                type="button"
                disabled={!canClick}
                onClick={() => canClick && onCellClick?.(idx, val)}
                aria-label={
                  isFree
                    ? "Free center star"
                    : isBlank
                      ? `Empty box ${idx + 1}`
                      : `Number ${val}${isMarked ? ", crossed off" : ""}`
                }
                aria-pressed={isSelected || undefined}
                className={`relative flex aspect-square items-center justify-center border-r border-b border-line/90 font-display font-extrabold tabular-nums transition-[background-color,transform] duration-(--dur-press) select-none disabled:cursor-default ${fontSizeClass} ${
                  canClick && !isMarked
                    ? "cursor-pointer hover:bg-surface-2/85 active:scale-[0.96]"
                    : ""
                } ${isJustCalled ? "bingo-stamp" : ""}`}
                style={{
                  backgroundColor: isSelected
                    ? ink.soft
                    : isJustCalled
                      ? ink.soft
                      : inWinningLine
                        ? `${ink.soft}cc`
                        : isMarked
                          ? "rgba(241, 243, 239, 0.55)"
                          : undefined,
                  boxShadow: isSelected ? `inset 0 0 0 2.5px ${ink.stroke}` : undefined,
                }}
              >
                {isFree ? (
                  <span
                    className="inline-flex size-7 items-center justify-center rounded-full sm:size-9"
                    style={{ backgroundColor: ink.soft, color: ink.stroke }}
                  >
                    <Star size={compact ? 14 : 18} fill="currentColor" aria-hidden="true" />
                  </span>
                ) : isBlank ? (
                  <span className="text-xs font-medium text-ink-3/50">·</span>
                ) : (
                  <span
                    className="relative z-10 leading-none"
                    style={{
                      color: isMarked ? ink.stroke : "var(--color-ink)",
                      opacity: isMarked ? 0.82 : 1,
                    }}
                  >
                    {val}
                  </span>
                )}

                {/* Individual cell biro X / diagonal cross */}
                {isMarked && !isFree ? (
                  <svg
                    viewBox="0 0 60 60"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full p-1"
                  >
                    <path
                      d="M12 48 L48 12"
                      pathLength={100}
                      stroke={ink.stroke}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      opacity={inWinningLine ? 0.5 : 0.72}
                      className={isJustCalled ? "bingo-slash" : ""}
                    />
                    <path
                      d="M14 14 L46 46"
                      pathLength={100}
                      stroke={ink.stroke}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      opacity={inWinningLine ? 0.35 : 0.45}
                      className={isJustCalled ? "bingo-slash" : ""}
                    />
                  </svg>
                ) : null}

                {/* Subtle 1-away dot on uncalled cells that finish a line */}
                {isOneAway ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1 right-1 size-1.5 rounded-full bg-accent sm:top-1.5 sm:right-1.5 sm:size-2"
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Continuous SVG strike-through lines for completed rows, columns, and diagonals */}
        {completedLines.length > 0 ? (
          <svg
            viewBox={`0 0 ${gridSize * 100} ${gridSize * 100}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          >
            {completedLines.map((line) => {
              const [x1, y1, x2, y2] = lineCoords(line, gridSize);
              return (
                <line
                  key={line.id}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  pathLength={100}
                  stroke={ink.stroke}
                  strokeWidth={gridSize >= 6 ? 11 : 13}
                  strokeLinecap="round"
                  opacity="0.34"
                  className="bingo-slash"
                />
              );
            })}
          </svg>
        ) : null}
      </div>
    </div>
  );
}

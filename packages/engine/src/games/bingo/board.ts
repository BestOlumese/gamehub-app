import type { Rng } from "../../types";
import { centerIndexFor, effectiveTargetLines, hasFreeCenter, maxNumberFor } from "./rules";
import type { BingoGridSize, BingoLine, BingoRules } from "./types";

const LINES_CACHE = new Map<BingoGridSize, BingoLine[]>();

/** All straight lines (rows, columns, and 2 main diagonals) for an N×N grid. */
export function allLines(gridSize: BingoGridSize): BingoLine[] {
  const cached = LINES_CACHE.get(gridSize);
  if (cached) return cached;

  const lines: BingoLine[] = [];
  for (let r = 0; r < gridSize; r++) {
    const cells: number[] = [];
    for (let c = 0; c < gridSize; c++) cells.push(r * gridSize + c);
    lines.push({ id: `r${r}`, kind: "row", index: r, cells });
  }
  for (let c = 0; c < gridSize; c++) {
    const cells: number[] = [];
    for (let r = 0; r < gridSize; r++) cells.push(r * gridSize + c);
    lines.push({ id: `c${c}`, kind: "col", index: c, cells });
  }
  const d0: number[] = [];
  const d1: number[] = [];
  for (let i = 0; i < gridSize; i++) {
    d0.push(i * gridSize + i);
    d1.push(i * gridSize + (gridSize - 1 - i));
  }
  lines.push({ id: "d0", kind: "diag", index: 0, cells: d0 });
  lines.push({ id: "d1", kind: "diag", index: 1, cells: d1 });

  LINES_CACHE.set(gridSize, lines);
  return lines;
}

/** Generate a valid random permutation board using the injected pure RNG. */
export function generateRandomBoard(
  gridSize: BingoGridSize,
  freeCenter: boolean,
  rng: Rng,
): number[] {
  const useCenter = hasFreeCenter(gridSize, freeCenter);
  const maxNum = maxNumberFor(gridSize, freeCenter);
  const nums = Array.from({ length: maxNum }, (_, i) => i + 1);
  const shuffled = rng.shuffle(nums);
  if (!useCenter) return shuffled;
  const center = centerIndexFor(gridSize);
  return [...shuffled.slice(0, center), 0, ...shuffled.slice(center)];
}

/** Strictly validate a player-submitted board permutation. */
export function isValidBoard(
  board: readonly number[],
  gridSize: BingoGridSize,
  freeCenter: boolean,
): boolean {
  const total = gridSize * gridSize;
  if (board.length !== total) return false;
  const useCenter = hasFreeCenter(gridSize, freeCenter);
  const center = useCenter ? centerIndexFor(gridSize) : -1;
  const maxNum = maxNumberFor(gridSize, freeCenter);
  const seen = new Uint8Array(maxNum + 1);

  for (let i = 0; i < total; i++) {
    const val = board[i];
    if (typeof val !== "number" || !Number.isInteger(val)) return false;
    if (i === center) {
      if (val !== 0) return false;
      continue;
    }
    if (val < 1 || val > maxNum) return false;
    if (seen[val] === 1) return false;
    seen[val] = 1;
  }
  return true;
}

export interface BoardEvaluation {
  completedLines: BingoLine[];
  hasDiagonal: boolean;
  markedCount: number;
  isFullHouse: boolean;
  closestMissing: number;
  oneAwayNumbers: number[];
}

/** Evaluate a single board against the current set of called numbers. */
export function evaluateBoard(
  board: readonly number[],
  calledSet: ReadonlySet<number>,
  gridSize: BingoGridSize,
): BoardEvaluation {
  const total = gridSize * gridSize;
  let markedCount = 0;
  for (let i = 0; i < total; i++) {
    const val = board[i] ?? -1;
    if (val === 0 || calledSet.has(val)) markedCount++;
  }

  const lines = allLines(gridSize);
  const completedLines: BingoLine[] = [];
  let hasDiagonal = false;
  let closestMissing: number = gridSize;
  const oneAwaySet = new Set<number>();

  for (const line of lines) {
    let missing = 0;
    let lastMissingNum = -1;
    for (const cellIdx of line.cells) {
      const val = board[cellIdx] ?? -1;
      if (val !== 0 && !calledSet.has(val)) {
        missing++;
        lastMissingNum = val;
      }
    }
    if (missing === 0) {
      completedLines.push(line);
      if (line.kind === "diag") hasDiagonal = true;
    } else {
      if (missing < closestMissing) closestMissing = missing;
      if (missing === 1 && lastMissingNum > 0) oneAwaySet.add(lastMissingNum);
    }
  }

  return {
    completedLines,
    hasDiagonal,
    markedCount,
    isFullHouse: markedCount === total,
    closestMissing: completedLines.length > 0 && markedCount === total ? 0 : closestMissing,
    oneAwayNumbers: [...oneAwaySet].sort((a, b) => a - b),
  };
}

/** Whether a board currently satisfies the room's Bingo win condition. */
export function qualifiesForBingo(evalResult: BoardEvaluation, rules: BingoRules): boolean {
  if (rules.targetLines === "full_house") return evalResult.isFullHouse;
  const needed = effectiveTargetLines(rules.gridSize, rules.targetLines);
  if (evalResult.completedLines.length < needed) return false;
  if (rules.diagonalRequired && !evalResult.hasDiagonal) return false;
  return true;
}

/** Return all numbers in 1..maxNumber that have not been called yet. */
export function uncalledNumbers(
  called: readonly number[],
  gridSize: BingoGridSize,
  freeCenter: boolean,
): number[] {
  const maxNum = maxNumberFor(gridSize, freeCenter);
  const set = new Set(called);
  const out: number[] = [];
  for (let n = 1; n <= maxNum; n++) {
    if (!set.has(n)) out.push(n);
  }
  return out;
}

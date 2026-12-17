import type { BotLevel, Rng, SeatIndex } from "../../types";
import { allLines, evaluateBoard, qualifiesForBingo, uncalledNumbers } from "./board";
import { effectiveTargetLines, hasFreeCenter } from "./rules";
import type { BingoAction, BingoRules, BingoState } from "./types";

/**
 * Pure, fair Bingo bots: read ONLY their own hidden board (`s.boards[seat]`) and public
 * called numbers (`s.called`). Never inspect opponents' boards.
 */
function pickNumberForBot(
  level: BotLevel,
  board: readonly number[],
  called: readonly number[],
  rules: BingoRules,
  rng: Rng,
): number {
  const uncalled = uncalledNumbers(called, rules.gridSize, rules.freeCenter);
  if (uncalled.length === 0) return 1;
  if (uncalled.length === 1) return uncalled[0] ?? 1;

  const calledSet = new Set(called);
  const lines = allLines(rules.gridSize);

  // Map each uncalled number to its cell index on this bot's own board.
  const posByNum = new Map<number, number>();
  for (let i = 0; i < board.length; i++) {
    const v = board[i];
    if (v && v > 0 && !calledSet.has(v)) posByNum.set(v, i);
  }

  // Precompute current status of each line on this bot's board.
  const lineMarked = lines.map((line) => {
    let marked = 0;
    for (const c of line.cells) {
      const v = board[c] ?? -1;
      if (v === 0 || calledSet.has(v)) marked++;
    }
    return marked;
  });

  if (level === "easy") {
    // Easy: 60% random uncalled number, 40% nudge along a partially filled line.
    if (rng.int(10) < 6) {
      return uncalled[rng.int(uncalled.length)] ?? uncalled[0] ?? 1;
    }
    const candidates: number[] = [];
    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const m = lineMarked[li] ?? 0;
      if (!line || m < 2 || m >= rules.gridSize) continue;
      for (const c of line.cells) {
        const v = board[c];
        if (v && v > 0 && !calledSet.has(v)) candidates.push(v);
      }
    }
    if (candidates.length > 0) {
      return candidates[rng.int(candidates.length)] ?? uncalled[0] ?? 1;
    }
    return uncalled[rng.int(uncalled.length)] ?? uncalled[0] ?? 1;
  }

  const currentEval = evaluateBoard(board, calledSet, rules.gridSize);
  const needDiag = rules.diagonalRequired && !currentEval.hasDiagonal;
  const target = effectiveTargetLines(rules.gridSize, rules.targetLines);

  // Precompute which lines pass through each cell index.
  const cellToLines: number[][] = Array.from({ length: board.length }, () => []);
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (!line) continue;
    for (const c of line.cells) cellToLines[c]?.push(li);
  }

  let bestScore = -Infinity;
  let bestNums: number[] = [];

  for (const num of uncalled) {
    const cell = posByNum.get(num);
    if (cell === undefined) continue;
    const touching = cellToLines[cell] ?? [];
    let newLines = 0;
    let newDiags = 0;
    let progressScore = 0;

    for (const li of touching) {
      const m = lineMarked[li] ?? 0;
      const line = lines[li];
      if (!line || m >= rules.gridSize) continue;
      const nextM = m + 1;
      if (nextM === rules.gridSize) {
        newLines++;
        if (line.kind === "diag") newDiags++;
      } else if (level === "medium") {
        // Medium: strong weight for 1-away / 2-away lines.
        const remaining = rules.gridSize - nextM;
        progressScore += remaining === 1 ? 30 : remaining === 2 ? 10 : 3;
        if (needDiag && line.kind === "diag") progressScore += 18;
      } else {
        // Hard: exponential fork weight (heavily builds overlapping 4-of-5 forks).
        progressScore += Math.pow(4, nextM);
        if (needDiag && line.kind === "diag") progressScore += Math.pow(4, nextM) * 1.6;
      }
    }

    let score = progressScore;
    if (level === "medium") {
      score += newLines * 120 + (needDiag ? newDiags * 90 : 0);
    } else {
      // Check if calling `num` wins immediately!
      const totalLinesAfter = currentEval.completedLines.length + newLines;
      const hasDiagAfter = currentEval.hasDiagonal || newDiags > 0;
      const winsNow =
        rules.targetLines === "full_house"
          ? currentEval.markedCount + 1 >= rules.gridSize * rules.gridSize
          : totalLinesAfter >= target && (!rules.diagonalRequired || hasDiagAfter);

      if (winsNow) {
        // Prefer the winning call that yields the MOST total lines (beats tiebreakers!).
        score = 1_000_000 + totalLinesAfter * 10_000 + newLines * 1_000;
      } else {
        // Value immediate line completions; huge bonus for double-strikes when bonus turn is on.
        score += newLines * 500;
        if (rules.doubleStrikeBonus && newLines >= 2) {
          score += 5_000 * newLines;
        }
        if (needDiag && newDiags > 0) score += 800;
        // Slight preference for high-intersection cells (center / corners) early on.
        score += touching.length * 4;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestNums = [num];
    } else if (score === bestScore) {
      bestNums.push(num);
    }
  }

  if (bestNums.length === 0) {
    return uncalled[rng.int(uncalled.length)] ?? 1;
  }
  return bestNums[rng.int(bestNums.length)] ?? bestNums[0] ?? 1;
}

export function bingoBot(
  level: BotLevel,
): (s: BingoState, seat: SeatIndex, rules: BingoRules, rng: Rng) => BingoAction {
  return (s, seat, rules, rng) => {
    if (s.phase === "prep") {
      return { type: "submit_board" };
    }
    if (s.phase === "shout") {
      return { type: "shout_bingo" };
    }
    if (s.phase === "play") {
      const board = s.boards[seat];
      if (!board) {
        const uncalled = uncalledNumbers(s.called, rules.gridSize, rules.freeCenter);
        return { type: "call", number: uncalled[0] ?? 1 };
      }
      // If bot already qualifies (e.g. sudden death), prioritize maximizing total lines!
      const calledSet = new Set(s.called);
      const effectiveLevel: BotLevel =
        s.suddenDeathSeats.includes(seat) &&
        qualifiesForBingo(evaluateBoard(board, calledSet, rules.gridSize), rules)
          ? level === "easy"
            ? "easy"
            : "hard"
          : level;
      const number = pickNumberForBot(effectiveLevel, board, s.called, rules, rng);
      return { type: "call", number };
    }
    // Fallback for unreachable phases.
    const fallback = hasFreeCenter(rules.gridSize, rules.freeCenter) ? 1 : 1;
    return { type: "call", number: fallback };
  };
}

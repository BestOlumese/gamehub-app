import type {
  BingoBanterId,
  BingoGridSize,
  BingoMatchMode,
  BingoRules,
  BingoTargetLines,
} from "./types";

export const bingoNaija: BingoRules = {
  turnSeconds: 20,
  gridSize: 5,
  targetLines: 5,
  freeCenter: false,
  diagonalRequired: false,
  prepMode: "quick",
  prepSeconds: 30,
  callMode: "players",
  callerSeconds: 4,
  shoutMode: "button",
  tieBreaker: "lines_caller_sudden_death",
  visibility: "letters",
  doubleStrikeBonus: false,
  reverseOnDouble: false,
  matchMode: "single",
  banter: true,
};

export const bingoQuick: BingoRules = {
  ...bingoNaija,
  turnSeconds: 12,
  gridSize: 4,
  targetLines: 4,
  prepMode: "instant",
  shoutMode: "auto",
  tieBreaker: "lines_caller_sudden_death",
  matchMode: "single",
};

export const bingoChaos: BingoRules = {
  ...bingoNaija,
  turnSeconds: 18,
  gridSize: 5,
  targetLines: 5,
  freeCenter: true,
  doubleStrikeBonus: true,
  reverseOnDouble: true,
  visibility: "blind",
  matchMode: "bo3",
};

export const bingoMarathon: BingoRules = {
  ...bingoNaija,
  turnSeconds: 22,
  gridSize: 6,
  targetLines: 5,
  diagonalRequired: true,
  prepSeconds: 40,
  matchMode: "bo3",
};

export const BINGO_BANTER: ReadonlyArray<{ id: BingoBanterId; label: string; text: string }> = [
  { id: "on_bing", label: "On B-I-N-G!", text: "I'm on B-I-N-G!" },
  { id: "dont_copy", label: "No peeking", text: "Don't copy my sheet!" },
  { id: "double_strike", label: "Double strike", text: "Double strike!" },
  { id: "one_box", label: "One box left", text: "One box left!" },
  { id: "e_choke", label: "E choke!", text: "E choke!" },
  { id: "sharp", label: "Sharp!", text: "Sharp call!" },
  { id: "my_number", label: "My number!", text: "Na my number!" },
  { id: "show_paper", label: "Show paper", text: "Show your paper!" },
];

const BANTER_MAP = new Map<string, string>(BINGO_BANTER.map((b) => [b.id, b.text]));

export function bingoBanterText(id: string): string | null {
  return BANTER_MAP.get(id) ?? null;
}

/** Whether free center is active (only odd grids 5×5 and 7×7 have a center cell). */
export function hasFreeCenter(gridSize: BingoGridSize, freeCenter: boolean): boolean {
  return freeCenter && gridSize % 2 === 1;
}

/** Highest callable number on the grid (N² normally, or N²-1 if center is ★). */
export function maxNumberFor(gridSize: BingoGridSize, freeCenter: boolean): number {
  return gridSize * gridSize - (hasFreeCenter(gridSize, freeCenter) ? 1 : 0);
}

/** Center cell index for odd grids, or -1 for even grids. */
export function centerIndexFor(gridSize: BingoGridSize): number {
  return gridSize % 2 === 1 ? Math.floor((gridSize * gridSize) / 2) : -1;
}

/** Maximum possible straight lines on an N×N grid (N rows + N cols + 2 diagonals). */
export function maxLinesFor(gridSize: BingoGridSize): number {
  return gridSize * 2 + 2;
}

/** Effective numeric line target (or total line count for full_house display). */
export function effectiveTargetLines(gridSize: BingoGridSize, target: BingoTargetLines): number {
  if (target === "full_house") return maxLinesFor(gridSize);
  return Math.min(target, maxLinesFor(gridSize));
}

/** Number of round wins needed to take the match. */
export function winsNeededFor(mode: BingoMatchMode): number {
  if (mode === "single") return 1;
  if (mode === "bo3") return 2;
  if (mode === "first_to_3") return 3;
  return 5; // "spell_bingo": B-I-N-G-O 5-win series
}

/** Header letters corresponding to the win target (classic B-I-N-G-O for 5 lines). */
export function headerLettersFor(target: BingoTargetLines): string[] {
  if (target === "full_house") return ["F", "U", "L", "L"];
  if (target === 3) return ["B", "I", "N"];
  if (target === 4) return ["B", "I", "N", "G"];
  if (target === 5) return ["B", "I", "N", "G", "O"];
  if (target === 6) return ["B", "I", "N", "G", "O", "+"];
  return ["B", "I", "N", "G", "O", "+", "+"];
}

export const MATCH_SERIES_LETTERS = ["B", "I", "N", "G", "O"] as const;

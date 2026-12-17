import type { RuleConfigBase, SeatIndex } from "../../types";

export type BingoGridSize = 4 | 5 | 6 | 7;
export type BingoTargetLines = 3 | 4 | 5 | 6 | 7 | "full_house";
export type BingoPrepMode = "quick" | "blank" | "instant";
export type BingoCallMode = "players" | "random_caller";
export type BingoShoutMode = "button" | "auto" | "reflex";
export type BingoTieBreaker =
  "lines_caller_sudden_death" | "lines_shared" | "sudden_death" | "shout_race";
export type BingoVisibility = "letters" | "blind";
export type BingoMatchMode = "single" | "bo3" | "first_to_3" | "spell_bingo";

export type BingoPhase = "prep" | "play" | "shout" | "round_reveal" | "ended";

export type BingoWinReason = "solo" | "lines" | "caller" | "sudden_death" | "shout_race" | "shared";

export const BINGO_BANTER_IDS = [
  "on_bing",
  "dont_copy",
  "double_strike",
  "one_box",
  "e_choke",
  "sharp",
  "my_number",
  "show_paper",
] as const;

export type BingoBanterId = (typeof BINGO_BANTER_IDS)[number];

export interface BingoRules extends RuleConfigBase {
  gridSize: BingoGridSize;
  targetLines: BingoTargetLines;
  freeCenter: boolean;
  diagonalRequired: boolean;
  prepMode: BingoPrepMode;
  prepSeconds: number;
  callMode: BingoCallMode;
  callerSeconds: number;
  shoutMode: BingoShoutMode;
  tieBreaker: BingoTieBreaker;
  visibility: BingoVisibility;
  doubleStrikeBonus: boolean;
  reverseOnDouble: boolean;
  matchMode: BingoMatchMode;
  banter: boolean;
}

export interface BingoLine {
  id: string;
  kind: "row" | "col" | "diag";
  index: number;
  cells: number[];
}

export interface BingoLastCall {
  number: number;
  by: SeatIndex | null;
  seq: number;
  /** Number of new lines completed on this call by the caller (or max across players). */
  doubleStrikeSeats: SeatIndex[];
}

export interface BingoRevealedPlayer {
  seat: SeatIndex;
  board: number[];
  completedLines: BingoLine[];
  markedCount: number;
  /** Fewest unmarked cells remaining on any incomplete line (0 if already qualified). */
  closestMissing: number;
  /** Uncalled numbers that would have completed a line for this player. */
  oneAwayNumbers: number[];
  winner: boolean;
}

export interface BingoRoundSummary {
  round: number;
  winners: SeatIndex[];
  reason: BingoWinReason;
  winningNumber: number | null;
  calledBy: SeatIndex | null;
  callsCount: number;
  called: number[];
  sheets: BingoRevealedPlayer[];
}

export interface BingoState {
  players: number;
  phase: BingoPhase;
  round: number;
  /** Mirrored rule metadata needed by `currentSeats` and `view` (which don't take `rules`). */
  targetLines: BingoTargetLines;
  visibility: BingoVisibility;
  callMode: BingoCallMode;
  /** Seat that calls first in the current round (rotates across multi-round matches). */
  starter: SeatIndex;
  /** Current caller in `callMode: "players"` (or sudden death). */
  turn: SeatIndex;
  direction: 1 | -1;
  /** Per-seat hidden grids (length N*N; 0 denotes free center ★). Never leaked during play. */
  boards: number[][];
  /** Per-seat ready status in `prep` phase. */
  ready: boolean[];
  /** Numbers called in order during the current round. */
  called: number[];
  lastCall: BingoLastCall | null;
  /** Previous completed line count per seat (for delta / double-strike detection). */
  lineCounts: number[];
  /** Seats eligible to shout BINGO! during `shout` phase. */
  shoutCandidates: SeatIndex[];
  /** Order in which candidates pressed SHOUT BINGO!. */
  shoutOrder: SeatIndex[];
  /** Seat that called the winning number triggering `shout` (null if random caller). */
  shoutTriggerSeat: SeatIndex | null;
  /** Seats locked in sudden death tiebreak (empty during normal play). */
  suddenDeathSeats: SeatIndex[];
  /** Server timestamp (ms) when current timed phase (`prep` or `shout`) expires. */
  phaseEndsAt: number | null;
  /** Cumulative match stats across rounds. */
  roundWins: number[];
  totalLines: number[];
  doubleStrikes: number[];
  /** Most recent finished round's revealed papers (shown in `round_reveal` and `ended`). */
  lastRound: BingoRoundSummary | null;
  /** Match winners once `phase === "ended"`. */
  matchWinners: SeatIndex[];
}

export type BingoAction =
  | { type: "submit_board"; board?: number[] }
  | { type: "call"; number: number }
  | { type: "shout_bingo" }
  | { type: "auto_call" }
  | { type: "advance" };

export interface BingoPublicPlayer {
  seat: SeatIndex;
  ready: boolean;
  /** Null when `visibility === "blind"` during active play. */
  lineCount: number | null;
  /** Null when `visibility === "blind"` during active play. */
  markedCount: number | null;
  roundWins: number;
  totalLines: number;
  doubleStrikes: number;
  shouted: boolean;
  inSuddenDeath: boolean;
}

export interface BingoView {
  phase: BingoPhase;
  round: number;
  gridSize: BingoGridSize;
  maxNumber: number;
  freeCenter: boolean;
  targetLines: BingoTargetLines;
  effectiveTarget: number;
  turn: SeatIndex | null;
  direction: 1 | -1;
  called: number[];
  lastCall: BingoLastCall | null;
  phaseEndsAt: number | null;
  suddenDeathSeats: SeatIndex[];
  /** Viewer's own grid during prep/play/shout; null for spectators. */
  myBoard: number[] | null;
  /** Viewer's own completed lines during play/shout; empty for spectators. */
  myLines: BingoLine[];
  /** Viewer's own marked cells count. */
  myMarkedCount: number;
  /** Viewer's own 1-away winning/line numbers (for subtle subtle cell hint if desired). */
  myOneAway: number[];
  /** Whether viewer currently has a valid BINGO! ready to shout. */
  canShout: boolean;
  /** Whether viewer already shouted during the current shout window. */
  hasShouted: boolean;
  /** Count of seats currently eligible to shout (no identity leak in blind mode). */
  shoutPendingCount: number;
  players: BingoPublicPlayer[];
  /** All revealed sheets during `round_reveal` and `ended` ("Show Papers!"). */
  lastRound: BingoRoundSummary | null;
  matchWinners: SeatIndex[];
}

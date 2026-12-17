import type { RuleConfigBase, SeatIndex } from "../../types";

export type ScumTitlePack = "hostel" | "classic" | "street";
export type ScumMatchMode = "points" | "first_to_masters";
export type ScumDeckOption = "auto" | 1 | 2;
export type ScumTaxLevel = "standard" | "master_only" | "light" | "off";
export type ScumSwapMode = "interactive" | "auto";
export type ScumFirstLead = "three_clubs" | "random";
export type ScumNextLead = "scum" | "master";
export type ScumPassMode = "hard" | "soft";
export type ScumEqualRank = "off" | "skip" | "skip_burn";
export type ScumDecree = "normal" | "revolution" | "eight_clear" | "blitz";
export type ScumPhase = "swap" | "play" | "hand_end" | "ended";

export type ScumRules = RuleConfigBase & {
  matchMode: ScumMatchMode;
  hands: 3 | 5 | 7;
  masterTarget: 2 | 3 | 4;
  titlePack: ScumTitlePack;
  decks: ScumDeckOption;
  jokers: 0 | 2;
  taxLevel: ScumTaxLevel;
  swapMode: ScumSwapMode;
  firstHandLead: ScumFirstLead;
  subsequentLead: ScumNextLead;
  passMode: ScumPassMode;
  twosBurn: boolean;
  revolution: boolean;
  fourKindBomb: boolean;
  eightClear: boolean;
  noPowerFinish: boolean;
  superTwo: boolean;
  equalRankRule: ScumEqualRank;
  suitLock: boolean;
  hostelFlair: boolean;
  mastersDecree: boolean;
};

export type ScumPileEntry = {
  seat: SeatIndex;
  cards: string[];
  /** Base card rank (3..15 where 15=2, 16=Joker). */
  rank: number;
  count: number;
  isBomb: boolean;
};

export type ScumSwapPair = {
  receiver: SeatIndex;
  giver: SeatIndex;
  count: number;
  /** Highest cards auto-collected from giver and added to receiver's hand. */
  receivedCards: string[];
  /** Return cards chosen by receiver (null until submitted). */
  returnedCards: string[] | null;
};

export type ScumHandSummary = {
  hand: number;
  /** Seat finishing order (index 0 = Master/1st, last = Scum). */
  order: SeatIndex[];
  /** Seats demoted to Scum via Power-Card Foul. */
  foulSeats: SeatIndex[];
  /** Points earned by each seat index this hand. */
  pointsAwarded: number[];
  /** Seat index who earned a +1 Throne Streak bonus (if any). */
  streakSeat: SeatIndex | null;
};

export type ScumStats = {
  masterCount: number;
  scumCount: number;
  bombsPlayed: number;
  revolutions: number;
  burns: number;
  currentStreak: number;
  bestStreak: number;
  fouls: number;
};

export type ScumState = {
  players: number;
  hand: number;
  phase: ScumPhase;
  phaseStartedAt: number;
  phaseEndsAt: number | null;
  /** Per-seat hands (SERVER ONLY — stripped in view()). */
  hands: string[][];
  /** Seat index whose turn it is to play (in `play` phase). */
  turn: SeatIndex;
  /** Current trick pile (oldest → newest). */
  pile: ScumPileEntry[];
  /** Seats locked out of the current trick (in `hard` pass mode; cleared on pile clear). */
  passed: SeatIndex[];
  /** Active suit lock signature (e.g. "S" or "HS") when `suitLock` is ON, or null. */
  lockedSuits: string | null;
  /** True when card ranks are inverted (3 highest, 2 lowest). */
  revolution: boolean;
  /** Active Master's Decree for the current hand. */
  decree: ScumDecree;
  /** Whether Master has submitted their decree this hand (when `mastersDecree` is ON). */
  decreePicked: boolean;
  /** Hand 1 first trick rule: opening play must contain a 3 of Clubs. */
  mustIncludeThreeClubs: boolean;
  /** Seats that finished cleanly this hand, in order. */
  finishedClean: SeatIndex[];
  /** Seats that committed a Power-Card Foul this hand (demoted to Scum at hand end). */
  fouledThisHand: SeatIndex[];
  /** Previous hand's finishing order (index 0 = current Master, last = current Scum). Empty on Hand 1. */
  prevOrder: SeatIndex[];
  /** Pending tax swaps during `swap` phase. */
  swaps: ScumSwapPair[];
  /** Cumulative match scores per seat. */
  scores: number[];
  /** Most recent completed hand summary (shown during `hand_end` and persisted for reference). */
  lastSummary: ScumHandSummary | null;
  /** Last clear/burn highlight (for Scum Sweep & burn animations). */
  lastClear: {
    by: SeatIndex;
    reason: "burn" | "bomb" | "eight" | "pass" | "four_row";
    at: number;
  } | null;
  stats: ScumStats[];
  /** Final match ranking groups once `phase === "ended"`. */
  places: SeatIndex[][] | null;
};

/** Public/per-seat view: hides all opponent hands and hides other pairs' private swap cards. */
export type ScumView = {
  players: number;
  hand: number;
  phase: ScumPhase;
  phaseStartedAt: number;
  phaseEndsAt: number | null;
  you: SeatIndex | null;
  myHand: string[];
  handCounts: number[];
  turn: SeatIndex;
  pile: ScumPileEntry[];
  passed: SeatIndex[];
  lockedSuits: string | null;
  revolution: boolean;
  decree: ScumDecree;
  decreePicked: boolean;
  mustIncludeThreeClubs: boolean;
  finishedClean: SeatIndex[];
  fouledThisHand: SeatIndex[];
  prevOrder: SeatIndex[];
  /** Public swap status (cards visible ONLY if `you` is receiver or giver of that swap). */
  swaps: Array<{
    receiver: SeatIndex;
    giver: SeatIndex;
    count: number;
    done: boolean;
    receivedCards: string[] | null;
    returnedCards: string[] | null;
  }>;
  scores: number[];
  lastSummary: ScumHandSummary | null;
  lastClear: ScumState["lastClear"];
  stats: ScumStats[];
  places: SeatIndex[][] | null;
};

export type ScumAction =
  | { type: "return_tax"; cards: string[]; decree?: ScumDecree }
  | { type: "set_decree"; decree: ScumDecree }
  | { type: "play"; cards: string[] }
  | { type: "pass" }
  | { type: "advance" };

export const SCUM_BANTER_IDS = [
  "pay_tax",
  "bow_master",
  "clear_floor",
  "who_drop_two",
  "revolution",
  "next_master",
  "hold_am",
  "sharp",
] as const;

export type ScumBanterId = (typeof SCUM_BANTER_IDS)[number];

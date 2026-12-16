import type { RuleConfigBase, SeatIndex } from "../../types";

export type SabiMode = "hot_seat" | "blitz" | "elimination" | "chain";
export type SabiAnswerMode = "typed" | "choice" | "mixed";
export type SabiAutocorrect = "forgiving" | "standard" | "strict";
export type SabiDifficulty = "easy" | "medium" | "hard" | "mixed" | "escalating";
export type SabiCategoryPick = "off" | "self" | "sabotage";
export type SabiQuestionKind = "qa" | "tf" | "number" | "flag" | "riddle" | "chain";

export const SABI_LIFELINES = [
  "four_choices",
  "hint",
  "fifty_fifty",
  "extra_time",
  "double_down",
  "skip",
] as const;
export type SabiLifeline = (typeof SABI_LIFELINES)[number];

export type SabiQuestionMeta = {
  flagCode?: string | undefined;
  numberAnswer?: number | undefined;
  tolerance?: number | undefined;
  unit?: string | undefined;
};

/** Question item injected into the pure engine at match setup. */
export type SabiQuestionItem = {
  id: string;
  niche: string;
  kind: SabiQuestionKind;
  difficulty: 1 | 2 | 3;
  prompt: string;
  answer: string;
  aliases: string[];
  distractors: string[];
  meta?: SabiQuestionMeta | undefined;
  explanation?: string | undefined;
};

export type SabiCustomQuestion = {
  prompt: string;
  answer: string;
  aliases: string[];
  distractors: string[];
};

export interface SabiRules extends RuleConfigBase {
  mode: SabiMode;
  answerMode: SabiAnswerMode;
  multiTry: boolean;
  autocorrect: SabiAutocorrect;
  /** Questions per player in Hot Seat; total questions in Blitz. */
  rounds: number;
  /** Starting hearts in Elimination and Chain modes (1–5). */
  lives: number;
  difficulty: SabiDifficulty;
  /** ["all"] for All Knowledge, or 1+ specific niche IDs. */
  niches: string[];
  reboundSteal: boolean;
  streaks: boolean;
  lifelines: boolean;
  categoryPick: SabiCategoryPick;
  finalWager: boolean;
  bonusChain: boolean;
  mixedFormats: boolean;
  /** Optional strict mode: forfeits turn if client reports leaving the tab. */
  strictExam: boolean;
  /** Private friend-group custom questions (up to 30). */
  customQuestions: SabiCustomQuestion[];
}

export type SabiAction =
  | { type: "pick_category"; niche: string }
  | { type: "set_wager"; amount: number }
  | {
      type: "submit";
      text?: string | undefined;
      choice?: number | undefined;
      leftTab?: boolean | undefined;
      pasted?: boolean | undefined;
    }
  | { type: "lifeline"; kind: SabiLifeline }
  | { type: "pass" }
  | { type: "tab_forfeit" }
  | { type: "advance" };

export type SabiPhase = "pick_category" | "wager" | "question" | "steal" | "reveal" | "ended";

export type SabiGuessLog = {
  seat: SeatIndex;
  text: string;
  status: "wrong" | "close" | "duplicate" | "correct";
  hint?: "spelling" | "specific" | undefined;
  at: number;
};

export type SabiSeatOutcome = {
  seat: SeatIndex;
  correct: boolean;
  delta: number;
  matched?: string | undefined;
  via?: "exact" | "alias" | "typo" | "phonetic" | "number" | "choice" | undefined;
  stolen?: boolean | undefined;
  leftTab?: boolean | undefined;
  pasted?: boolean | undefined;
  forfeited?: boolean | undefined;
  ms?: number | undefined;
};

export type SabiReveal = {
  questionId: string;
  niche: string;
  kind: SabiQuestionKind;
  prompt: string;
  answer: string;
  explanation?: string | undefined;
  flagCode?: string | undefined;
  isFinalWager: boolean;
  isChain: boolean;
  chainCount?: number | undefined;
  outcomes: SabiSeatOutcome[];
};

export type SabiSeatStats = {
  correct: number;
  answered: number;
  bestStreak: number;
  steals: number;
  fastestMs: number | null;
};

export type SabiActiveQuestion = {
  item: SabiQuestionItem;
  /** Shuffled options (used in choice / mixed / four_choices lifeline). */
  choices: string[];
  /** Index of canonical answer in `choices` (HIDDEN from clients until reveal!). */
  correctChoice: number;
  /** True when the question renders as 4-choice rather than typed input. */
  asChoice: boolean;
  /** True if active seat used 4-choices lifeline (50% points). */
  usedFourChoices: boolean;
  /** True if active seat used Hint lifeline (75% points). */
  usedHint: boolean;
  /** Indices eliminated by 50/50 lifeline. */
  eliminatedChoices: number[];
  /** True if active seat activated 2× Double Down. */
  doubled: boolean;
  /** True if +10s extra time was added. */
  extraTimeUsed: boolean;
  /** Active question is a Final Wager showdown. */
  isFinalWager: boolean;
  /** Chain mode / bonus chain state: accepted answers already used this round. */
  chainUsed: string[];
  chainUsedNorm: string[];
  chainPassCount: number;
  /** Seats who have already locked in / finished answering (Blitz or Steal or single-shot). */
  done: SeatIndex[];
  /** Outcomes recorded so far for this question (Blitz collects all seats before reveal). */
  outcomes: SabiSeatOutcome[];
  /** Live wrong/close guess ticker for table comedy & nudges. */
  guesses: SabiGuessLog[];
  /** Seat whose turn it is (Hot Seat / Elimination / Chain); null in Blitz / Final Wager. */
  hotSeat: SeatIndex | null;
  /** Original owner who missed (excluded from Steal window). */
  missedSeat: SeatIndex | null;
};

export interface SabiState {
  players: number;
  order: SeatIndex[];
  /** Index in `order` of the current turn holder. */
  turnIdx: number;
  /** Total completed questions so far (excluding skipped). */
  questionNum: number;
  /** Planned main questions before Final Wager (Hot Seat / Blitz). */
  totalMain: number;
  /** Completed full laps across players (used for escalation & timer tightening). */
  roundNum: number;
  phase: SabiPhase;
  phaseStartedAt: number;
  phaseEndsAt: number | null;
  scores: number[];
  streaks: number[];
  lives: number[];
  eliminated: SeatIndex[];
  /** Per-seat remaining lifelines. */
  lifelines: Array<Record<SabiLifeline, number>>;
  /** Per-seat match telemetry for result awards. */
  stats: SabiSeatStats[];
  /** Category pick state (when categoryPick !== "off"). */
  pickSeat: SeatIndex | null;
  pickTarget: SeatIndex | null;
  pickOptions: string[];
  chosenNiche: string | null;
  /** Secret wagers for Final Wager round (null = not submitted yet). */
  wagers: Array<number | null>;
  finalWagerDone: boolean;
  bonusChainDone: boolean;
  /** Active question (null during pick_category / wager / reveal / ended). */
  current: SabiActiveQuestion | null;
  /** Last resolved reveal card. */
  reveal: SabiReveal | null;
  /** Remaining shuffled standard questions (HIDDEN from clients!). */
  deck: SabiQuestionItem[];
  /** Remaining shuffled chain prompts (HIDDEN from clients!). */
  chainDeck: SabiQuestionItem[];
  /** Used question IDs (for telemetry / no-repeat). */
  usedIds: string[];
  places: SeatIndex[][] | null;
}

/** Public view of the active question — NEVER includes answer, aliases, or correctChoice! */
export type SabiPublicQuestion = {
  id: string;
  niche: string;
  kind: SabiQuestionKind;
  difficulty: 1 | 2 | 3;
  prompt: string;
  flagCode?: string | undefined;
  unit?: string | undefined;
  choices: string[];
  asChoice: boolean;
  eliminatedChoices: number[];
  hintMask: string | null;
  usedFourChoices: boolean;
  doubled: boolean;
  extraTimeUsed: boolean;
  isFinalWager: boolean;
  chainUsed: string[];
  chainPassCount: number;
  done: SeatIndex[];
  guesses: SabiGuessLog[];
  hotSeat: SeatIndex | null;
  missedSeat: SeatIndex | null;
};

export interface SabiView {
  players: number;
  order: SeatIndex[];
  turnSeat: SeatIndex;
  questionNum: number;
  totalMain: number;
  roundNum: number;
  phase: SabiPhase;
  phaseStartedAt: number;
  phaseEndsAt: number | null;
  scores: number[];
  streaks: number[];
  lives: number[];
  eliminated: SeatIndex[];
  lifelines: Array<Record<SabiLifeline, number>>;
  stats: SabiSeatStats[];
  pickSeat: SeatIndex | null;
  pickTarget: SeatIndex | null;
  pickOptions: string[];
  /** Wagers submitted (boolean per seat while secret; viewer sees own wager number). */
  wagerLocked: boolean[];
  myWager: number | null;
  /** Revealed wagers once phase === "question" (final wager) or "reveal". */
  wagersShown: Array<number | null> | null;
  current: SabiPublicQuestion | null;
  reveal: SabiReveal | null;
  places: SeatIndex[][] | null;
  you: SeatIndex | null;
}

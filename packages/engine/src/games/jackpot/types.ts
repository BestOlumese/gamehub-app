import type { RuleConfigBase, SeatIndex } from "../../types";

export type JackpotDeckStyle = "whot" | "classic";
export type JackpotPassMode = "relay" | "simultaneous" | "center_swap";
export type JackpotSignalPool = "all" | "tells_banter" | "tells_only";
export type JackpotHuddleFreq = "caught" | "every_round" | "every_two" | "never";
export type JackpotSuspectMode = "exact_seat" | "pair";
export type JackpotCorrectSuspect = "caller_plus" | "caught_minus" | "cut_reset";
export type JackpotWrongSuspect = "caller_minus" | "accused_plus" | "round_lockout";
export type JackpotFalseJackpot = "caller_minus" | "opponents_plus";
export type JackpotSuspectLimit = 1 | 2 | 0; // 0 = unlimited
export type JackpotWrongCooldown = 0 | 5 | -1; // -1 = rest of round

export type JackpotSignalCategory = "tell" | "banter" | "fidget";

export const JACKPOT_BUILT_IN_SIGNALS = [
  // Avatar Micro-Tells (7)
  "wink",
  "double_blink",
  "scratch_ear",
  "adjust_glasses",
  "sip_drink",
  "cough",
  "nod_twice",
  // Naija Banter Code Words (5)
  "banter_abeg",
  "banter_omo",
  "banter_sharp",
  "banter_wahala",
  "banter_wait",
  // Card Fidgets (3)
  "fan_hand",
  "tap_table",
  "double_tap_card",
] as const;

export type JackpotBuiltInSignalId = (typeof JACKPOT_BUILT_IN_SIGNALS)[number];
export type JackpotSignalId = JackpotBuiltInSignalId | "custom";

export interface JackpotRules extends RuleConfigBase {
  deck: JackpotDeckStyle;
  passMode: JackpotPassMode;
  /** Target score / letters to win: 4, 5, or 7 (spells J-A-C-K-P-O-T). */
  targetScore: 4 | 5 | 7;
  /** Which signal categories are available in the huddle & table dock. */
  signalPool: JackpotSignalPool;
  /** Allow an optional custom typed code word in human rooms. */
  customWord: boolean;
  /** Show subtle idle avatar blinks/sways (never firing a pair's exact agreed sign). */
  idleFidgets: boolean;
  /** Allow partners to pick a Fake/Bait sign in the huddle alongside their Real sign. */
  fakeSignSlot: boolean;
  /** Double Jackpot (+2) when both partners hold 4-of-a-kind at the same time. */
  doubleJackpot: boolean;
  /** Number of Wild Whot (20) / Wild Joker cards mixed into the deck (0, 1, or 2). */
  wildWhot: 0 | 1 | 2;
  /** Prevent passing back the exact card you just received in Relay mode. */
  noPassBack: boolean;
  /** Reverse passing direction every round instead of always clockwise. */
  alternateDirection: boolean;
  /** When the 8 s mid-match Sign-Swap Huddle triggers. */
  huddleFrequency: JackpotHuddleFreq;
  /** Exact opponent seat check vs either partner on the suspected pair. */
  suspectMode: JackpotSuspectMode;
  /** Strict Signal-Only Suspect: opponent is only caught if they already signaled this round. */
  strictSignalOnly: boolean;
  /** Max Suspect calls per team per round (0 = unlimited). */
  suspectLimit: JackpotSuspectLimit;
  /** Lockout after a wrong Suspect: 0s (none), 5s, or -1 (rest of round). */
  wrongSuspectCooldown: JackpotWrongCooldown;
  /** Scoring outcome when Suspect catches a 4-of-a-kind. */
  correctSuspect: JackpotCorrectSuspect;
  /** Scoring outcome on a wrong Suspect call. */
  wrongSuspect: JackpotWrongSuspect;
  /** Scoring outcome on a false Jackpot call. */
  falseJackpot: JackpotFalseJackpot;
  /** Final winning letter must come from a real Jackpot (not a Suspect penalty). */
  winOnJackpotOnly: boolean;
  /** Casual toggle: allow calling Jackpot for your own 4-of-a-kind (OFF in Naija Standard). */
  selfJackpot: boolean;
  /** Lobby option: shuffle seats into random pairs automatically when the game starts. */
  randomPairs: boolean;
  /** Lobby option: shuffle pairs on every rematch. */
  shuffleOnRematch: boolean;
}

export type JackpotAction =
  | {
      type: "set_huddle";
      realSign: JackpotSignalId;
      fakeSign?: JackpotBuiltInSignalId | null | undefined;
      customWord?: string | null | undefined;
    }
  | { type: "lock_huddle" }
  | { type: "pass"; card: string }
  | { type: "swap_center"; handCard: string; centerIndex: number }
  | { type: "vote_flush" }
  | { type: "signal"; signal: JackpotSignalId; text?: string | undefined }
  | { type: "call_jackpot"; double?: boolean | undefined }
  | { type: "call_suspect"; targetSeat: SeatIndex }
  | { type: "advance" };

export type JackpotPhase = "huddle" | "play" | "reveal" | "ended";

export type JackpotTeamSign = {
  realSign: JackpotSignalId;
  fakeSign: JackpotBuiltInSignalId | null;
  customWord: string | null;
  proposedBy: SeatIndex | null;
  lockedSeats: SeatIndex[];
};

export type JackpotPublicTell = {
  id: number;
  seat: SeatIndex;
  signal: JackpotSignalId;
  text?: string | undefined;
  at: number;
};

export type JackpotRevealKind =
  | "jackpot"
  | "double_jackpot"
  | "false_jackpot"
  | "suspect_caught"
  | "suspect_wrong"
  | "deadlock_reshuffle";

export type JackpotReveal = {
  kind: JackpotRevealKind;
  callerSeat: SeatIndex;
  callerTeam: number;
  targetSeat: SeatIndex | null;
  targetTeam: number | null;
  /** Revealed hands of the seats checked during this call. */
  shownHands: Array<{ seat: SeatIndex; cards: string[]; hasFour: boolean }>;
  /** Score deltas per team index. */
  scoreDeltas: number[];
  /** Headline shown on the Table-Slam Reveal overlay. */
  headline: string;
  detail: string;
  /** Trigger a Sign-Swap Huddle after this reveal? */
  nextHuddle: boolean;
};

export interface JackpotState {
  players: number;
  pairs: number;
  round: number;
  phase: JackpotPhase;
  phaseStartedAt: number;
  phaseEndsAt: number | null;
  /** Score (letters earned, 0..targetScore) per team index (0..pairs-1). */
  scores: number[];
  /** Passing direction (+1 clockwise, -1 counter-clockwise). */
  direction: 1 | -1;
  /** Seat currently holding 5 cards (relay) or active to swap (center_swap). */
  holder: SeatIndex;
  /** Starter seat for rotating starts across rounds. */
  starter: SeatIndex;
  /** Private hands per seat (HIDDEN from other players & spectators!). */
  hands: string[][];
  /** Center 4 face-up cards (used in center_swap mode). */
  center: string[];
  /** Reserve stock & discard (used in center_swap mode; HIDDEN from clients!). */
  stock: string[];
  discard: string[];
  /** Seats who voted to flush the center 4 cards in center_swap mode. */
  flushVotes: SeatIndex[];
  /** Private simultaneous-pass choices per seat (HIDDEN until all pick!). */
  pendingPass: Array<string | null>;
  /** Exact card last received by each seat in relay mode (for noPassBack). */
  lastReceived: Array<string | null>;
  /** Total passes in the current round (deadlock protection). */
  roundPasses: number;
  /** Total rounds elapsed (safety bound). */
  totalRounds: number;
  /** Private team signal plans (HIDDEN: each viewer sees ONLY their own team's plan!). */
  teamSigns: JackpotTeamSign[];
  /** Teams currently asked to pick/confirm signs in the huddle (usually all pairs, or caught pair). */
  huddleTeams: number[];
  /** Public rolling feed of recent tells/banter/fidgets this round. */
  recentTells: JackpotPublicTell[];
  tellSeq: number;
  /** Public memory for fair non-cheating bots: tells seen right before a team scored Jackpot. */
  observedWins: Array<{ team: number; signals: JackpotSignalId[] }>;
  /** Seats who fired at least one tell this round (for strictSignalOnly). */
  signaledThisRound: boolean[];
  /** Suspect calls used per team this round. */
  suspectsUsed: number[];
  /** Per-team suspect lockout timestamp (null = not locked, Infinity-like large ts = rest of round). */
  suspectLockedUntil: Array<number | null>;
  /** Per-team rest-of-round lockout flag. */
  suspectRoundLocked: boolean[];
  /** Last Table-Slam Reveal payload. */
  reveal: JackpotReveal | null;
  /** Match stats per seat for result awards. */
  stats: Array<{ jackpots: number; catches: number; bluffs: number; falseCalls: number }>;
  /** Final seat rankings when ended (winning pair tied for 1st, etc.). */
  places: SeatIndex[][] | null;
}

/** Public view sent to a client — strictly strips all other seats' hands and other teams' signs! */
export interface JackpotView {
  players: number;
  pairs: number;
  round: number;
  phase: JackpotPhase;
  phaseStartedAt: number;
  phaseEndsAt: number | null;
  scores: number[];
  direction: 1 | -1;
  holder: SeatIndex;
  /** Card counts per seat (never card identities!). */
  handCounts: number[];
  /** Your own cards ONLY (empty for spectators). */
  myHand: string[];
  /** Card you cannot pass right back this turn (if noPassBack is ON). */
  myBlockedCard: string | null;
  /** Whether each seat has locked a simultaneous pass pick (card itself stays hidden!). */
  passPicked: boolean[];
  myPendingPass: string | null;
  center: string[];
  stockCount: number;
  flushVotes: SeatIndex[];
  /** Your own team index & partner seat (null for spectators). */
  you: SeatIndex | null;
  myTeam: number | null;
  myPartner: SeatIndex | null;
  /** ONLY your own team's secret sign plan (null for spectators!). */
  myTeamSign: JackpotTeamSign | null;
  /** Which teams are still deciding in the huddle. */
  huddleTeams: number[];
  huddleLockedTeams: boolean[];
  recentTells: JackpotPublicTell[];
  signaledThisRound: boolean[];
  suspectsUsed: number[];
  mySuspectLockedUntil: number | null;
  mySuspectRoundLocked: boolean;
  reveal: JackpotReveal | null;
  stats: Array<{ jackpots: number; catches: number; bluffs: number; falseCalls: number }>;
  places: SeatIndex[][] | null;
}

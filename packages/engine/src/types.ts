import type { z } from "zod";

export const GAME_SLUGS = [
  "whot",
  "ludo",
  "snakes",
  "tictactoe",
  "rps",
  "chess",
  "draughts",
  "plots",
  "football",
  "sabi",
  "jackpot",
  "scum",
  "bingo",
  "mole",
] as const;
export type GameSlug = (typeof GAME_SLUGS)[number];

export type SeatIndex = number;

export type GameEvent = { type: string } & Record<string, unknown>;

export type Result<T, E> = { ok: true; state: T; events: GameEvent[] } | { ok: false; error: E };

export interface Rng {
  /** Uniform integer in [0, maxExclusive), rejection sampling (no modulo bias). */
  int(maxExclusive: number): number;
  /** Fisher–Yates; returns a new array. */
  shuffle<T>(arr: readonly T[]): T[];
  /** Draws consumed so far (persisted so the stream can be replayed). */
  counter(): number;
}

export interface Ctx<R> {
  rng: Rng;
  rules: R;
  /**
   * Server time, injected by the room. Logging only, except in games with a real clock
   * (chess), where it's the authoritative time a move arrived.
   */
  now: number;
}

export interface RuleConfigBase {
  /** 10–120, default 30. */
  turnSeconds: number;
}

export type RuleErrorCode =
  | "NOT_YOUR_TURN"
  | "ILLEGAL_MOVE"
  | "GAME_OVER"
  | "BAD_ACTION"
  | "MUST_ANSWER_PENALTY"
  | "MUST_PLAY_REQUESTED_SHAPE"
  | "NO_SUCH_CARD"
  | "NOT_ALLOWED"
  | "NEED_SIX"
  | "OVERSHOOT"
  | "ALREADY_THREW";

export type BotLevel = "easy" | "medium" | "hard";

export interface GameDefinition<S, A, V, R extends RuleConfigBase> {
  slug: GameSlug;
  minPlayers: number;
  maxPlayers: number;
  presets: { naija: R } & Record<string, R>;
  ruleSchema: z.ZodType<R>;
  /** Validates actions arriving from clients before `apply` sees them. */
  actionSchema: z.ZodType<A>;
  /**
   * A new game. `first` is the seat that moves first (the room's "Who goes first" setting;
   * 0 when not given). Simultaneous games (RPS) ignore it.
   */
  setup(players: number, ctx: Ctx<R>, first?: SeatIndex, carry?: ReadonlyArray<unknown>): S;
  /**
   * What each seat takes from a finished game into its next one in a tournament (a Football
   * Draft squad), handed back to `setup` as `carry` for that seat. Null: nothing to carry.
   */
  carryOut?(s: S): Array<unknown | null>;
  currentSeats(s: S): SeatIndex[];
  legalActions(s: S, seat: SeatIndex, rules: R): A[];
  apply(s: S, input: { seat: SeatIndex; action: A }, ctx: Ctx<R>): Result<S, RuleErrorCode>;
  /** What happens when a turn timer runs out (randomness injected, like everywhere else). */
  timeoutAction(s: S, seat: SeatIndex, rules: R, rng: Rng): A;
  /**
   * A move the server makes on its own after a pause (e.g. "next round" 2.5 s
   * after a round ends). The room applies it as `seat` once `afterMs` passes
   * (or at the absolute server timestamp `at` when provided, so mid-phase
   * actions like dropping clues never push the phase deadline back).
   */
  autoAdvance(s: S, rules: R): { seat: SeatIndex; action: A; afterMs: number; at?: number } | null;
  /**
   * Optional pause (ms) before turn clocks start after an event, so a client-side
   * animation (e.g. the RPS reveal) doesn't eat into the next turn. Keyed by event type.
   */
  eventPauses?: Partial<Record<string, number | ((e: GameEvent) => number)>>;
  /**
   * Play a whole turn in one go: an auto-advance with `afterMs: 0` and a bot's follow-up
   * actions (same seat still to move) are applied straight away in the same storage write.
   * The client paces the burst of events (docs/13 rule 4: a Ludo roll + move = 1 write).
   */
  chainTurns?: boolean;
  /**
   * How long a bot "thinks" before this move, as [min, max] ms (the room picks a time in
   * between). Lets a quick move (going to market) be quick and a big one (a Whot) take a
   * moment, so people can follow what bots do. Default: [300, 900]. Declare the `action`
   * parameter only if you use it: the room previews the move for it (a one-parameter version, like
   * chess with its costly search, gets no preview and must not read `action`).
   */
  botThinkMs?(s: S, action: A): readonly [number, number];
  /**
   * The server time by which `seat` must act (a chess clock's flag time, an abort window),
   * replacing the room's flat `turnSeconds` clock. Null: no deadline. When it passes, the
   * room applies `timeoutAction`.
   */
  turnDeadline?(s: S, seat: SeatIndex, rules: R): number | null;
  /**
   * A bot's answer when it isn't its turn (accept a takeback, decline a draw), applied by
   * the room straight after the action that asked. Null: nothing to answer.
   */
  botReply?(s: S, seat: SeatIndex, rules: R): A | null;
  /**
   * Whether running out of time here counts towards being marked away (3 in a row and a bot
   * takes over). Default true; false where waiting is a normal choice (an auction you sit out).
   */
  timeoutCounts?(s: S, seat: SeatIndex): boolean;
  /** The game ended without a result (chess abort): the room goes back to the lobby. */
  aborted?(s: S): boolean;
  /** MUST strip hidden info. The only engine output that reaches clients. */
  view(s: S, viewer: SeatIndex | "spectator"): V;
  isOver(s: S): boolean;
  /** Places; inner arrays are ties. */
  ranking(s: S): SeatIndex[][];
  bots: Record<BotLevel, (s: S, seat: SeatIndex, rules: R, rng: Rng) => A>;
}

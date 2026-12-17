import type {
  JackpotBuiltInSignalId,
  JackpotRules,
  JackpotSignalCategory,
  JackpotSignalId,
} from "./types";
import type { SeatIndex } from "../../types";

export type JackpotSignalMeta = {
  id: JackpotBuiltInSignalId;
  category: JackpotSignalCategory;
  label: string;
  short: string;
  /** Spoken bubble line for banter code words. */
  banterText?: string;
};

/** All 15 curated built-in secret signals across Avatar Tells, Naija Banter, and Card Fidgets. */
export const JACKPOT_SIGNALS: readonly JackpotSignalMeta[] = [
  // Avatar Micro-Tells (7)
  { id: "wink", category: "tell", label: "Wink", short: "Wink" },
  { id: "double_blink", category: "tell", label: "Double blink", short: "Blink" },
  { id: "scratch_ear", category: "tell", label: "Scratch ear", short: "Ear" },
  { id: "adjust_glasses", category: "tell", label: "Adjust glasses", short: "Glasses" },
  { id: "sip_drink", category: "tell", label: "Sip drink", short: "Sip" },
  { id: "cough", category: "tell", label: 'Clear throat ("Ahem")', short: "Ahem" },
  { id: "nod_twice", category: "tell", label: "Nod twice", short: "Nod" },
  // Naija Banter Code Words (5)
  {
    id: "banter_abeg",
    category: "banter",
    label: 'Say "Abeg pass"',
    short: "Abeg pass",
    banterText: "Abeg pass",
  },
  { id: "banter_omo", category: "banter", label: 'Say "Omo!"', short: "Omo!", banterText: "Omo!" },
  {
    id: "banter_sharp",
    category: "banter",
    label: 'Say "Sharp!"',
    short: "Sharp!",
    banterText: "Sharp!",
  },
  {
    id: "banter_wahala",
    category: "banter",
    label: 'Say "No wahala"',
    short: "No wahala",
    banterText: "No wahala",
  },
  {
    id: "banter_wait",
    category: "banter",
    label: 'Say "Wait first"',
    short: "Wait first",
    banterText: "Wait first",
  },
  // Card Fidgets (3)
  { id: "fan_hand", category: "fidget", label: "Fan your cards", short: "Fan cards" },
  { id: "tap_table", category: "fidget", label: "Tap the table", short: "Tap table" },
  { id: "double_tap_card", category: "fidget", label: "Flip a card edge", short: "Flip card" },
] as const;

const SIGNAL_MAP = new Map<string, JackpotSignalMeta>(JACKPOT_SIGNALS.map((s) => [s.id, s]));

export function signalInfo(id: JackpotSignalId): {
  id: JackpotSignalId;
  category: JackpotSignalCategory;
  label: string;
  short: string;
  banterText?: string;
} {
  const found = SIGNAL_MAP.get(id);
  if (found) return found;
  return {
    id: "custom",
    category: "banter",
    label: "Custom code word",
    short: "Custom word",
  };
}

export function allowedBuiltInSignals(
  pool: JackpotRules["signalPool"],
): readonly JackpotSignalMeta[] {
  if (pool === "tells_only") return JACKPOT_SIGNALS.filter((s) => s.category === "tell");
  if (pool === "tells_banter") return JACKPOT_SIGNALS.filter((s) => s.category !== "fidget");
  return JACKPOT_SIGNALS;
}

export function isSignalAllowed(signal: JackpotSignalId, rules: JackpotRules): boolean {
  if (signal === "custom") return rules.customWord;
  return allowedBuiltInSignals(rules.signalPool).some((s) => s.id === signal);
}

export const JACKPOT_LETTERS = ["J", "A", "C", "K", "P", "O", "T"] as const;

export const PAIR_NAMES = ["Pair A", "Pair B", "Pair C", "Pair D"] as const;

export const PAIR_COLOURS = ["#9E4B18", "#1D4ED8", "#0A7B4C", "#8B2D65"] as const;

/** Team index (0..pairs-1): partners always sit directly opposite each other. */
export function teamOf(seat: SeatIndex, players: number): number {
  const pairs = Math.max(2, Math.floor(players / 2));
  return ((seat % pairs) + pairs) % pairs;
}

/** Partner seat index sitting directly opposite `seat`. */
export function partnerOf(seat: SeatIndex, players: number): SeatIndex {
  const pairs = Math.max(2, Math.floor(players / 2));
  return (seat + pairs) % players;
}

/** Both seat indices belonging to `team`. */
export function teamSeats(team: number, players: number): [SeatIndex, SeatIndex] {
  const pairs = Math.max(2, Math.floor(players / 2));
  return [team, team + pairs];
}

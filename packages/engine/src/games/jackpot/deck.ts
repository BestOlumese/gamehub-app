import type { Rng } from "../../types";
import type { JackpotDeckStyle, JackpotPassMode } from "./types";

export type WhotShape = "circle" | "triangle" | "cross" | "square" | "star";
export type ClassicSuit = "S" | "H" | "D" | "C";

export type ParsedCard =
  | { deck: "whot"; wild: true; label: "20"; group: "wild" }
  | { deck: "whot"; wild: false; shape: WhotShape; num: number; group: WhotShape }
  | { deck: "classic"; wild: true; label: "W"; group: "wild" }
  | { deck: "classic"; wild: false; rank: string; suit: ClassicSuit; group: string };

const WHOT_NUMS: Record<WhotShape, readonly number[]> = {
  circle: [1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14],
  triangle: [1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14],
  cross: [1, 2, 3, 5, 7, 10, 11, 13, 14],
  square: [1, 2, 3, 5, 7, 10, 11, 13, 14],
  star: [1, 2, 3, 4, 5, 7, 8],
};

const CLASSIC_RANKS = ["A", "K", "Q", "J", "10", "9", "8", "7", "6", "5"] as const;
const CLASSIC_SUITS: readonly ClassicSuit[] = ["S", "H", "D", "C"];

/** Parses a compact Jackpot card ID into display + grouping info (browser-safe). */
export function parseCard(id: string): ParsedCard {
  if (id.startsWith("whot-20")) {
    return { deck: "whot", wild: true, label: "20", group: "wild" };
  }
  if (id.startsWith("joker")) {
    return { deck: "classic", wild: true, label: "W", group: "wild" };
  }
  if (id.startsWith("c-")) {
    // Format: c-<rank>-<suit>-<copy>
    const parts = id.split("-");
    const rank = parts[1] ?? "A";
    const suit = (parts[2] ?? "S") as ClassicSuit;
    return { deck: "classic", wild: false, rank, suit, group: rank };
  }
  // Format: <shape>-<num>-<copy>
  const parts = id.split("-");
  const shape = (parts[0] ?? "circle") as WhotShape;
  const num = Number(parts[1] ?? 1);
  return { deck: "whot", wild: false, shape, num, group: shape };
}

export const isWildCard = (id: string): boolean => parseCard(id).wild;

export const cardGroup = (id: string): string => parseCard(id).group;

/** True when `hand` holds 4 cards of the same shape/rank (counting Wild Whot/Joker as any group). */
export function hasFourOfAKind(hand: readonly string[]): boolean {
  if (hand.length < 4) return false;
  let wilds = 0;
  const counts = new Map<string, number>();
  for (const c of hand) {
    const p = parseCard(c);
    if (p.wild) wilds += 1;
    else counts.set(p.group, (counts.get(p.group) ?? 0) + 1);
  }
  if (wilds >= 4) return true;
  for (const n of counts.values()) {
    if (n + wilds >= 4) return true;
  }
  return false;
}

/** Returns the dominant non-wild group and its count (including wilds), useful for bot play & UI hints. */
export function handProgress(hand: readonly string[]): { group: string | null; count: number } {
  let wilds = 0;
  const counts = new Map<string, number>();
  for (const c of hand) {
    const p = parseCard(c);
    if (p.wild) wilds += 1;
    else counts.set(p.group, (counts.get(p.group) ?? 0) + 1);
  }
  let bestGroup: string | null = null;
  let bestCount = 0;
  for (const [g, n] of counts.entries()) {
    if (n > bestCount) {
      bestGroup = g;
      bestCount = n;
    }
  }
  return { group: bestGroup, count: Math.min(4, bestCount + wilds) };
}

function makeWhotGroup(shape: WhotShape, count: number): string[] {
  const nums = WHOT_NUMS[shape];
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const num = nums[i % nums.length] ?? 1;
    const copy = Math.floor(i / nums.length);
    out.push(`${shape}-${num}-${copy}`);
  }
  return out;
}

function makeClassicRank(rank: string, count = 4): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const suit = CLASSIC_SUITS[i % 4] ?? "S";
    const copy = Math.floor(i / 4);
    out.push(`c-${rank}-${suit}-${copy}`);
  }
  return out;
}

/**
 * Builds a balanced deck for `players` (4, 6, or 8) with guaranteed >= 4 copies of every active
 * shape/rank so nobody is ever trapped chasing an impossible 3-card set.
 */
export function buildDeck(
  players: number,
  deckStyle: JackpotDeckStyle,
  passMode: JackpotPassMode,
  wildWhot: 0 | 1 | 2,
  rng: Rng,
): string[] {
  const cards: string[] = [];

  if (deckStyle === "whot") {
    if (passMode === "relay") {
      // Exact circulating sizes: 4p=17, 6p=25, 8p=33
      if (players <= 4) {
        cards.push(
          ...makeWhotGroup("circle", 5),
          ...makeWhotGroup("triangle", 4),
          ...makeWhotGroup("cross", 4),
          ...makeWhotGroup("square", 4),
        );
      } else if (players <= 6) {
        cards.push(
          ...makeWhotGroup("circle", 5),
          ...makeWhotGroup("triangle", 5),
          ...makeWhotGroup("cross", 5),
          ...makeWhotGroup("square", 5),
          ...makeWhotGroup("star", 5),
        );
      } else {
        cards.push(
          ...makeWhotGroup("circle", 8),
          ...makeWhotGroup("triangle", 8),
          ...makeWhotGroup("cross", 8),
          ...makeWhotGroup("square", 5),
          ...makeWhotGroup("star", 4),
        );
      }
    } else if (passMode === "simultaneous") {
      // Exact multiples of 4: 4p=16, 6p=24, 8p=32
      if (players <= 4) {
        cards.push(
          ...makeWhotGroup("circle", 4),
          ...makeWhotGroup("triangle", 4),
          ...makeWhotGroup("cross", 4),
          ...makeWhotGroup("square", 4),
        );
      } else if (players <= 6) {
        cards.push(
          ...makeWhotGroup("circle", 8),
          ...makeWhotGroup("triangle", 4),
          ...makeWhotGroup("cross", 4),
          ...makeWhotGroup("square", 4),
          ...makeWhotGroup("star", 4),
        );
      } else {
        cards.push(
          ...makeWhotGroup("circle", 8),
          ...makeWhotGroup("triangle", 8),
          ...makeWhotGroup("cross", 8),
          ...makeWhotGroup("square", 4),
          ...makeWhotGroup("star", 4),
        );
      }
    } else {
      // center_swap: hands + 4 center + reserve stock (4p=24, 6p=32, 8p=40)
      if (players <= 4) {
        cards.push(
          ...makeWhotGroup("circle", 8),
          ...makeWhotGroup("triangle", 4),
          ...makeWhotGroup("cross", 4),
          ...makeWhotGroup("square", 4),
          ...makeWhotGroup("star", 4),
        );
      } else if (players <= 6) {
        cards.push(
          ...makeWhotGroup("circle", 8),
          ...makeWhotGroup("triangle", 8),
          ...makeWhotGroup("cross", 8),
          ...makeWhotGroup("square", 4),
          ...makeWhotGroup("star", 4),
        );
      } else {
        cards.push(
          ...makeWhotGroup("circle", 8),
          ...makeWhotGroup("triangle", 8),
          ...makeWhotGroup("cross", 8),
          ...makeWhotGroup("square", 8),
          ...makeWhotGroup("star", 8),
        );
      }
    }
  } else {
    // Classic Playing Cards (Ranks A, K, Q, J, 10, 9, 8, 7, 6, 5)
    const numRanks = passMode === "center_swap" ? Math.min(10, players + 2) : Math.min(8, players);
    for (let r = 0; r < numRanks; r++) {
      cards.push(...makeClassicRank(CLASSIC_RANKS[r] ?? "A", 4));
    }
    if (passMode === "relay") {
      // Add 1 extra card of the first rank (so starter gets 5 cards, total = players*4 + 1).
      cards.push(`c-${CLASSIC_RANKS[0]}-S-1`);
    }
  }

  // Mix in optional Wild Whot (20) / Wild Joker cards by replacing tail cards cleanly.
  const wildPrefix = deckStyle === "whot" ? "whot-20" : "joker";
  for (let w = 0; w < wildWhot && w < cards.length; w++) {
    cards[cards.length - 1 - w] = `${wildPrefix}-${w === 0 ? "a" : "b"}`;
  }

  return rng.shuffle(cards);
}

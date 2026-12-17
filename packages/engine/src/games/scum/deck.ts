import type { Rng } from "../../types";
import type { ScumPileEntry, ScumRules } from "./types";

export type ScumSuit = "C" | "D" | "H" | "S";

export type ParsedScumCard =
  | { joker: true; rank: 16; label: "JK"; copy: number }
  | { joker: false; rank: number; label: string; suit: ScumSuit; copy: number };

const SUITS: readonly ScumSuit[] = ["C", "D", "H", "S"];
const SUIT_ORDER: Record<ScumSuit, number> = { C: 0, D: 1, H: 2, S: 3 };

/** Natural ranks in ascending standard order: 3..15 (15 = "2"). */
export const RANK_ENTRIES: ReadonlyArray<{ rank: number; label: string }> = [
  { rank: 3, label: "3" },
  { rank: 4, label: "4" },
  { rank: 5, label: "5" },
  { rank: 6, label: "6" },
  { rank: 7, label: "7" },
  { rank: 8, label: "8" },
  { rank: 9, label: "9" },
  { rank: 10, label: "10" },
  { rank: 11, label: "J" },
  { rank: 12, label: "Q" },
  { rank: 13, label: "K" },
  { rank: 14, label: "A" },
  { rank: 15, label: "2" },
];

const LABEL_TO_RANK = new Map<string, number>(RANK_ENTRIES.map((e) => [e.label, e.rank]));
const RANK_TO_LABEL = new Map<number, string>([
  ...RANK_ENTRIES.map((e) => [e.rank, e.label] as const),
  [16, "JK"],
]);

export function rankLabel(rank: number): string {
  return RANK_TO_LABEL.get(rank) ?? String(rank);
}

/** Parses card IDs like `"3-C-0"`, `"10-S-1"`, `"2-H-0"`, `"JK-0"`. */
export function parseScumCard(id: string): ParsedScumCard {
  if (id.startsWith("JK-")) {
    return { joker: true, rank: 16, label: "JK", copy: Number(id.slice(3)) || 0 };
  }
  const parts = id.split("-");
  const label = parts[0] ?? "3";
  const suit = (parts[1] ?? "C") as ScumSuit;
  const copy = Number(parts[2] ?? 0) || 0;
  const rank = LABEL_TO_RANK.get(label) ?? 3;
  return { joker: false, rank, label, suit, copy };
}

/** Effective comparison strength: higher number beats lower number (Joker always 100). */
export function cardStrength(rank: number, revolution: boolean): number {
  if (rank === 16) return 100;
  return revolution ? 18 - rank : rank;
}

/** The highest natural rank under current order (2 normally, 3 during Revolution). */
export function topNaturalRank(revolution: boolean): number {
  return revolution ? 3 : 2 + 13; // 3 in Revolution, 15 ("2") normally
}

/** Whether `rank` is considered a power/burn card for `noPowerFinish`. */
export function isPowerRank(rank: number, revolution: boolean, eightClearActive: boolean): boolean {
  if (rank === 16) return true;
  if (rank === topNaturalRank(revolution)) return true;
  if (eightClearActive && rank === 8) return true;
  return false;
}

/** Sorts cards low → high under the active Revolution state (then by suit and copy). */
export function sortScumHand(cards: readonly string[], revolution: boolean): string[] {
  return [...cards].sort((a, b) => {
    const pa = parseScumCard(a);
    const pb = parseScumCard(b);
    const diff = cardStrength(pa.rank, revolution) - cardStrength(pb.rank, revolution);
    if (diff !== 0) return diff;
    if (!pa.joker && !pb.joker) {
      const sd = SUIT_ORDER[pa.suit] - SUIT_ORDER[pb.suit];
      if (sd !== 0) return sd;
    }
    return pa.copy - pb.copy;
  });
}

/** Groups a hand into low → high rank stacks (ideal for mobile smart selection). */
export function groupHandByRank(
  cards: readonly string[],
  revolution: boolean,
): Array<{ rank: number; label: string; strength: number; cards: string[] }> {
  const sorted = sortScumHand(cards, revolution);
  const groups: Array<{ rank: number; label: string; strength: number; cards: string[] }> = [];
  for (const id of sorted) {
    const p = parseScumCard(id);
    const last = groups.at(-1);
    if (last && last.rank === p.rank) {
      last.cards.push(id);
    } else {
      groups.push({
        rank: p.rank,
        label: p.label,
        strength: cardStrength(p.rank, revolution),
        cards: [id],
      });
    }
  }
  return groups;
}

/** Returns the `count` strongest cards (server-enforced Scum tax). */
export function highestCards(
  hand: readonly string[],
  count: number,
  revolution: boolean,
): string[] {
  const sorted = sortScumHand(hand, revolution);
  return sorted.slice(Math.max(0, sorted.length - count));
}

/** Returns the `count` weakest cards (auto-return on timeout or instant auto-swap). */
export function lowestCards(hand: readonly string[], count: number, revolution: boolean): string[] {
  return sortScumHand(hand, revolution).slice(0, count);
}

/** Sorted suit signature for non-joker cards (e.g. `"S"`, `"HS"`), or `""` for Jokers. */
export function suitSignature(cards: readonly string[]): string {
  const suits: ScumSuit[] = [];
  for (const id of cards) {
    const p = parseScumCard(id);
    if (!p.joker) suits.push(p.suit);
  }
  if (suits.length === 0) return "";
  suits.sort((a, b) => SUIT_ORDER[a] - SUIT_ORDER[b]);
  return suits.join("");
}

export function deckCountFor(players: number, opt: ScumRules["decks"]): 1 | 2 {
  if (opt === 1 || opt === 2) return opt;
  return players >= 6 ? 2 : 1;
}

export function buildScumDeck(players: number, rules: ScumRules, rng: Rng): string[] {
  const decks = deckCountFor(players, rules.decks);
  const cards: string[] = [];
  for (let copy = 0; copy < decks; copy++) {
    for (const { label } of RANK_ENTRIES) {
      for (const suit of SUITS) {
        cards.push(`${label}-${suit}-${copy}`);
      }
    }
  }
  for (let j = 0; j < rules.jokers; j++) {
    cards.push(`JK-${j}`);
  }
  return rng.shuffle(cards);
}

export type PlayCheckInput = {
  pile: readonly ScumPileEntry[];
  revolution: boolean;
  lockedSuits: string | null;
  mustIncludeThreeClubs: boolean;
  rules: ScumRules;
};

export type ValidatedPlay =
  | {
      ok: true;
      rank: number;
      count: number;
      isBomb: boolean;
      isSuperTwo: boolean;
      isEqual: boolean;
    }
  | { ok: false; reason: string };

/**
 * Pure validator shared between the engine and browser UI so legal hints & 1-tap selection
 * match server validation 100%.
 */
export function validateScumPlay(
  hand: readonly string[],
  cards: readonly string[],
  ctx: PlayCheckInput,
): ValidatedPlay {
  if (cards.length === 0) return { ok: false, reason: "Select at least one card." };
  const unique = new Set(cards);
  if (unique.size !== cards.length) return { ok: false, reason: "Duplicate cards selected." };

  const handSet = new Set(hand);
  for (const c of cards) {
    if (!handSet.has(c)) return { ok: false, reason: "Card not in hand." };
  }

  const parsed = cards.map(parseScumCard);
  const firstRank = parsed[0]?.rank ?? 3;
  if (!parsed.every((p) => p.rank === firstRank)) {
    return { ok: false, reason: "All cards in a play must share the same rank." };
  }

  const top = ctx.pile.at(-1) ?? null;

  // Hand 1 opening trick: must include a 3 of Clubs!
  if (!top && ctx.mustIncludeThreeClubs) {
    const hasThreeClubs = cards.some((c) => c === "3-C-0" || c === "3-C-1");
    if (!hasThreeClubs) return { ok: false, reason: "Opening play must include the 3 of Clubs." };
  }

  const isBomb = ctx.rules.fourKindBomb && cards.length >= 4 && firstRank !== 16;

  // Leading a fresh trick: any matching set is legal.
  if (!top) {
    return {
      ok: true,
      rank: firstRank,
      count: cards.length,
      isBomb,
      isSuperTwo: false,
      isEqual: false,
    };
  }

  const myStr = cardStrength(firstRank, ctx.revolution);
  const topStr = cardStrength(top.rank, ctx.revolution);

  // Case A: 4-of-a-Kind Bomb beats any non-bomb pile, or a weaker bomb!
  if (isBomb) {
    if (!top.isBomb) {
      return {
        ok: true,
        rank: firstRank,
        count: cards.length,
        isBomb: true,
        isSuperTwo: false,
        isEqual: false,
      };
    }
    if (cards.length > top.count || (cards.length === top.count && myStr > topStr)) {
      return {
        ok: true,
        rank: firstRank,
        count: cards.length,
        isBomb: true,
        isSuperTwo: false,
        isEqual: false,
      };
    }
    return { ok: false, reason: "Need a stronger 4-of-a-kind bomb." };
  }

  // Can't beat a bomb without a stronger bomb (or Jokers of matching size).
  if (top.isBomb && firstRank !== 16) {
    return { ok: false, reason: "Only a higher bomb can beat a 4-of-a-kind bomb." };
  }

  // Case B: Super 2 — a single top natural card (2, or 3 in Revolution) clears singles, pairs, or triples!
  if (
    ctx.rules.superTwo &&
    cards.length === 1 &&
    firstRank === topNaturalRank(ctx.revolution) &&
    top.count <= 3 &&
    !top.isBomb &&
    myStr > topStr
  ) {
    return { ok: true, rank: firstRank, count: 1, isBomb: false, isSuperTwo: true, isEqual: false };
  }

  // Case C: Standard follow (exact same card count).
  if (cards.length !== top.count) {
    return {
      ok: false,
      reason: `Play ${top.count} matching ${top.count === 1 ? "card" : "cards"} (or pass).`,
    };
  }

  // Suit Lock check (Jokers bypass suit lock).
  if (ctx.lockedSuits && firstRank !== 16) {
    if (suitSignature(cards) !== ctx.lockedSuits) {
      return { ok: false, reason: `Suit Lock active: match suit ${ctx.lockedSuits}.` };
    }
  }

  if (myStr > topStr) {
    return {
      ok: true,
      rank: firstRank,
      count: cards.length,
      isBomb: false,
      isSuperTwo: false,
      isEqual: false,
    };
  }

  if (myStr === topStr && ctx.rules.equalRankRule !== "off" && firstRank !== 16) {
    return {
      ok: true,
      rank: firstRank,
      count: cards.length,
      isBomb: false,
      isSuperTwo: false,
      isEqual: true,
    };
  }

  return { ok: false, reason: `Must beat ${rankLabel(top.rank)}.` };
}

/**
 * Generates deduplicated legal plays for `hand` (sorted weakest → strongest) for bots and UI hints.
 * When Suit Lock is active on multi-card plays, searches matching suit subsets cleanly.
 */
export function legalScumPlays(hand: readonly string[], ctx: PlayCheckInput): string[][] {
  const groups = groupHandByRank(hand, ctx.revolution);
  const top = ctx.pile.at(-1) ?? null;
  const out: string[][] = [];

  for (const g of groups) {
    // When leading: generate sizes 1..g.cards.length
    if (!top) {
      if (ctx.mustIncludeThreeClubs) {
        const threeC = g.cards.find((c) => c === "3-C-0" || c === "3-C-1");
        if (!threeC) continue;
        const rest = g.cards.filter((c) => c !== threeC);
        for (let k = 1; k <= g.cards.length; k++) {
          const pick = [threeC, ...rest.slice(0, k - 1)];
          if (validateScumPlay(hand, pick, ctx).ok) out.push(pick);
        }
      } else {
        for (let k = 1; k <= g.cards.length; k++) {
          const pick = g.cards.slice(0, k);
          if (validateScumPlay(hand, pick, ctx).ok) out.push(pick);
        }
      }
      continue;
    }

    // Standard follow of exact top.count (handling Suit Lock if active)
    if (g.cards.length >= top.count) {
      if (ctx.lockedSuits && g.rank !== 16) {
        const pick = pickMatchingSuits(g.cards, ctx.lockedSuits);
        if (pick && validateScumPlay(hand, pick, ctx).ok) out.push(pick);
      } else {
        const pick = g.cards.slice(0, top.count);
        if (validateScumPlay(hand, pick, ctx).ok) out.push(pick);
      }
    }

    // Super 2 single play over pairs/triples
    if (
      ctx.rules.superTwo &&
      top.count > 1 &&
      top.count <= 3 &&
      g.rank === topNaturalRank(ctx.revolution)
    ) {
      const single = g.cards.slice(0, 1);
      if (validateScumPlay(hand, single, ctx).ok) out.push(single);
    }

    // 4-of-a-Kind Bomb over smaller plays
    if (ctx.rules.fourKindBomb && g.rank !== 16 && g.cards.length >= 4 && top.count !== 4) {
      const quad = g.cards.slice(0, 4);
      if (validateScumPlay(hand, quad, ctx).ok) out.push(quad);
    }
  }

  return out;
}

/** Finds a subset of `cards` whose sorted suit signature equals `lockedSuits`, or null. */
export function pickMatchingSuits(cards: readonly string[], lockedSuits: string): string[] | null {
  const needed = [...lockedSuits];
  const pool = [...cards];
  const chosen: string[] = [];
  for (const s of needed) {
    const idx = pool.findIndex((c) => {
      const p = parseScumCard(c);
      return !p.joker && p.suit === s;
    });
    if (idx < 0) return null;
    chosen.push(pool.splice(idx, 1)[0] as string);
  }
  return chosen;
}

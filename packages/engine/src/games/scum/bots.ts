import type { BotLevel, Rng, SeatIndex } from "../../types";
import {
  cardStrength,
  groupHandByRank,
  isPowerRank,
  legalScumPlays,
  lowestCards,
  parseScumCard,
  topNaturalRank,
} from "./deck";
import type { ScumAction, ScumDecree, ScumRules, ScumState } from "./types";

function pickDecreeForBot(hand: readonly string[], level: BotLevel): ScumDecree {
  if (level === "easy") return "normal";
  let lows = 0;
  let highs = 0;
  let eights = 0;
  for (const id of hand) {
    const p = parseScumCard(id);
    if (p.joker) highs += 2;
    else if (p.rank <= 6) lows += 1;
    else if (p.rank >= 13) highs += 1;
    if (!p.joker && p.rank === 8) eights += 1;
  }
  if (lows >= highs + 2) return "revolution";
  if (eights >= 2) return "eight_clear";
  return "normal";
}

function pickReturnCards(
  hand: readonly string[],
  count: number,
  level: BotLevel,
  rng: Rng,
): string[] {
  if (hand.length <= count) return [...hand];
  if (level === "easy") {
    return rng.shuffle(hand).slice(0, count);
  }
  // Medium / Hard: prefer giving back weakest SINGLETONS first so we don't break pairs/triples/quads!
  const groups = groupHandByRank(hand, false);
  const scored: Array<{ id: string; score: number }> = [];
  for (const g of groups) {
    const setPenalty =
      g.cards.length >= 4 ? 30 : g.cards.length === 3 ? 16 : g.cards.length === 2 ? 8 : 0;
    for (const id of g.cards) {
      scored.push({ id, score: g.strength + setPenalty });
    }
  }
  scored.sort((a, b) => a.score - b.score);
  return scored.slice(0, count).map((x) => x.id);
}

/**
 * Non-cheating bots for Master & Scum (Easy / Medium / Hard).
 * Only ever reads `s.hands[seat]` and public counts/pile — never peeks at rivals' cards.
 */
export function scumBotAction(
  s: ScumState,
  seat: SeatIndex,
  rules: ScumRules,
  level: BotLevel,
  rng: Rng,
): ScumAction {
  const hand = s.hands[seat] ?? [];

  if (s.phase === "swap") {
    const mySwap = s.swaps.find((sw) => sw.receiver === seat && sw.returnedCards === null);
    const isMaster = s.prevOrder[0] === seat;
    if (mySwap) {
      const cards = pickReturnCards(hand, mySwap.count, level, rng);
      const decree =
        isMaster && rules.mastersDecree && !s.decreePicked
          ? pickDecreeForBot(
              hand.filter((c) => !cards.includes(c)),
              level,
            )
          : undefined;
      return decree ? { type: "return_tax", cards, decree } : { type: "return_tax", cards };
    }
    if (isMaster && rules.mastersDecree && !s.decreePicked) {
      return { type: "set_decree", decree: pickDecreeForBot(hand, level) };
    }
    return { type: "pass" };
  }

  if (s.phase !== "play" || s.turn !== seat || hand.length === 0) {
    return { type: "pass" };
  }

  const legal = legalScumPlays(hand, {
    pile: s.pile,
    revolution: s.revolution,
    lockedSuits: s.lockedSuits,
    mustIncludeThreeClubs: s.mustIncludeThreeClubs,
    rules,
  });

  const leading = s.pile.length === 0;
  if (legal.length === 0) {
    // Should never happen when leading, defensive fallback:
    if (leading) return { type: "play", cards: lowestCards(hand, 1, s.revolution) };
    return { type: "pass" };
  }

  const eightClearActive = rules.eightClear || s.decree === "eight_clear";
  const topNat = topNaturalRank(s.revolution);
  const minOppCards = Math.min(
    ...s.hands.map((h, i) => (i === seat || h.length === 0 ? 99 : h.length)).concat([99]),
  );

  // Filter out Power-Card Fouls whenever we have a safe alternative!
  const nonFoul = rules.noPowerFinish
    ? legal.filter((cards) => {
        if (cards.length < hand.length) return true;
        const rank = parseScumCard(cards[0] ?? "").rank;
        return !isPowerRank(rank, s.revolution, eightClearActive);
      })
    : legal;
  const pool = nonFoul.length > 0 ? nonFoul : legal;

  if (level === "easy") {
    // Easy occasionally passes on high piles, otherwise plays a low random legal play.
    if (!leading && rng.int(4) === 0) return { type: "pass" };
    const slice = pool.slice(0, Math.min(3, pool.length));
    const chosen = slice[rng.int(slice.length)] ?? pool[0] ?? lowestCards(hand, 1, s.revolution);
    return { type: "play", cards: chosen };
  }

  // Score every legal play (lower = better for Medium & Hard)
  const groups = groupHandByRank(hand, s.revolution);
  const countByRank = new Map<number, number>(groups.map((g) => [g.rank, g.cards.length]));

  let bestPlay: string[] | null = null;
  let bestScore = Infinity;

  for (const cards of pool) {
    const rank = parseScumCard(cards[0] ?? "").rank;
    const str = cardStrength(rank, s.revolution);
    const totalOfRank = countByRank.get(rank) ?? cards.length;
    const isPower = isPowerRank(rank, s.revolution, eightClearActive);
    const isBomb = rules.fourKindBomb && cards.length >= 4 && rank !== 16;
    const clearsHand = cards.length === hand.length;

    let score = str;

    // Immediate clean win!
    if (clearsHand && (!rules.noPowerFinish || !isPower)) {
      return { type: "play", cards };
    }

    if (leading) {
      // Shed multi-card low sets first when leading!
      score -= (cards.length - 1) * 5;
      // Avoid breaking a pair/triple/quad when leading a smaller set
      if (cards.length < totalOfRank) score += 12;
      // Don't waste power cards early on a fresh lead unless almost out
      if (isPower && hand.length > 3) score += 24;
      // Hard bot: trigger Revolution early if hand is packed with low cards!
      if (level === "hard" && rules.revolution && cards.length >= 4 && rank !== 16) {
        const weakCount = hand.filter(
          (c) => cardStrength(parseScumCard(c).rank, s.revolution) <= 7,
        ).length;
        if (weakCount >= hand.length / 2) score -= 22;
      }
    } else {
      // Following a trick:
      // Penalize breaking bigger sets (e.g. splitting a triple to play a single)
      if (cards.length < totalOfRank) score += 10;
      // Save bombs, Jokers, and 2s unless an opponent is close to winning or we're nearly out!
      if (isBomb) {
        score += minOppCards <= 2 || hand.length <= 5 ? -4 : 30;
      } else if (rank === 16 || rank === topNat) {
        score += minOppCards <= 2 || hand.length <= 3 ? 2 : 22;
      } else if (eightClearActive && rank === 8) {
        score += minOppCards <= 3 || hand.length <= 4 ? -3 : 10;
      }
      // Under noPowerFinish, try to unload power cards BEFORE they become our last card!
      if (rules.noPowerFinish && isPower && hand.length <= 4 && !clearsHand) {
        score -= 14;
      }
    }

    if (score < bestScore) {
      bestScore = score;
      bestPlay = cards;
    }
  }

  // Hard/Medium pass strategically instead of burning a 2/Joker/Bomb on an early low trick
  if (!leading && bestPlay && hand.length > 4 && minOppCards > 3 && bestScore >= 32) {
    return { type: "pass" };
  }

  if (bestPlay) return { type: "play", cards: bestPlay };
  return leading
    ? { type: "play", cards: pool[0] ?? lowestCards(hand, 1, s.revolution) }
    : { type: "pass" };
}

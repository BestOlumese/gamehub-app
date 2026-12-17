import { err, ok } from "../../result";
import type { GameDefinition, GameEvent, Rng, SeatIndex } from "../../types";
import { scumBotAction } from "./bots";
import {
  buildScumDeck,
  highestCards,
  isPowerRank,
  legalScumPlays,
  lowestCards,
  sortScumHand,
  suitSignature,
  topNaturalRank,
  validateScumPlay,
} from "./deck";
import { scumChaos, scumDaifugo, scumNaija, scumQuick, titleForPosition } from "./rules";
import { scumActionSchema, scumRulesSchema } from "./schemas";
import type { ScumAction, ScumRules, ScumState, ScumSwapPair, ScumView } from "./types";

const SWAP_MS = 15_000;
const HAND_END_MS = 3_600;

function draft(s: ScumState): ScumState {
  return {
    ...s,
    hands: s.hands.map((h) => [...h]),
    pile: s.pile.map((p) => ({ ...p, cards: [...p.cards] })),
    passed: [...s.passed],
    finishedClean: [...s.finishedClean],
    fouledThisHand: [...s.fouledThisHand],
    prevOrder: [...s.prevOrder],
    swaps: s.swaps.map((sw) => ({
      ...sw,
      receivedCards: [...sw.receivedCards],
      returnedCards: sw.returnedCards ? [...sw.returnedCards] : null,
    })),
    scores: [...s.scores],
    lastSummary: s.lastSummary
      ? {
          ...s.lastSummary,
          order: [...s.lastSummary.order],
          foulSeats: [...s.lastSummary.foulSeats],
          pointsAwarded: [...s.lastSummary.pointsAwarded],
        }
      : null,
    lastClear: s.lastClear ? { ...s.lastClear } : null,
    stats: s.stats.map((st) => ({ ...st })),
    places: s.places ? s.places.map((g) => [...g]) : null,
  };
}

function effectiveTurnMs(rules: ScumRules, s: ScumState): number {
  const sec = s.decree === "blitz" ? Math.min(rules.turnSeconds, 10) : rules.turnSeconds;
  return sec * 1000;
}

function computeRanking(s: ScumState): SeatIndex[][] {
  const seats = Array.from({ length: s.players }, (_, i) => i);
  seats.sort((a, b) => {
    const scoreDiff = (s.scores[b] ?? 0) - (s.scores[a] ?? 0);
    if (scoreDiff !== 0) return scoreDiff;
    const masterDiff = (s.stats[b]?.masterCount ?? 0) - (s.stats[a]?.masterCount ?? 0);
    if (masterDiff !== 0) return masterDiff;
    return (s.stats[a]?.scumCount ?? 0) - (s.stats[b]?.scumCount ?? 0);
  });

  const groups: SeatIndex[][] = [];
  for (const seat of seats) {
    const prev = groups.at(-1);
    const ref = prev?.[0];
    if (
      prev &&
      ref !== undefined &&
      (s.scores[seat] ?? 0) === (s.scores[ref] ?? 0) &&
      (s.stats[seat]?.masterCount ?? 0) === (s.stats[ref]?.masterCount ?? 0)
    ) {
      prev.push(seat);
    } else {
      groups.push([seat]);
    }
  }
  return groups;
}

function buildTaxPairs(
  prevOrder: readonly SeatIndex[],
  rules: ScumRules,
): Array<{ receiver: SeatIndex; giver: SeatIndex; count: number }> {
  const n = prevOrder.length;
  if (n < 3 || rules.taxLevel === "off") return [];
  const master = prevOrder[0];
  const scum = prevOrder[n - 1];
  if (master === undefined || scum === undefined || master === scum) return [];

  const mainCount = rules.taxLevel === "light" ? 1 : 2;
  const pairs: Array<{ receiver: SeatIndex; giver: SeatIndex; count: number }> = [
    { receiver: master, giver: scum, count: mainCount },
  ];

  // In 5–8 player games under standard/light tax, Chief ↔ Vice Scum also swap 1 card!
  if (n >= 5 && (rules.taxLevel === "standard" || rules.taxLevel === "light")) {
    const viceMaster = prevOrder[1];
    const viceScum = prevOrder[n - 2];
    if (viceMaster !== undefined && viceScum !== undefined && viceMaster !== viceScum) {
      pairs.push({ receiver: viceMaster, giver: viceScum, count: 1 });
    }
  }
  return pairs;
}

function openingSeatForHand(
  d: ScumState,
  rules: ScumRules,
  firstSeat: SeatIndex,
): { seat: SeatIndex; mustThreeClubs: boolean } {
  if (d.hand === 1) {
    if (rules.firstHandLead === "three_clubs") {
      const holder = d.hands.findIndex((h) => h.includes("3-C-0") || h.includes("3-C-1"));
      if (holder >= 0) return { seat: holder, mustThreeClubs: true };
    }
    return { seat: firstSeat % d.players, mustThreeClubs: false };
  }
  const master = d.prevOrder[0] ?? 0;
  const scum = d.prevOrder[d.prevOrder.length - 1] ?? 0;
  return {
    seat: rules.subsequentLead === "master" ? master : scum,
    mustThreeClubs: false,
  };
}

function beginPlay(
  d: ScumState,
  rules: ScumRules,
  firstSeat: SeatIndex,
  now: number,
  events: GameEvent[],
) {
  // Apply Master's Decree if revolution was chosen!
  d.revolution = d.decree === "revolution";
  d.hands = d.hands.map((h) => sortScumHand(h, d.revolution));
  const open = openingSeatForHand(d, rules, firstSeat);
  d.turn = open.seat;
  d.mustIncludeThreeClubs = open.mustThreeClubs;
  d.pile = [];
  d.passed = [];
  d.lockedSuits = null;
  d.phase = "play";
  d.phaseStartedAt = now;
  d.phaseEndsAt = now + effectiveTurnMs(rules, d);
  events.push({ type: "hand_started", hand: d.hand, turn: d.turn, decree: d.decree });
}

function dealNewHand(
  d: ScumState,
  rules: ScumRules,
  rng: Rng,
  firstSeat: SeatIndex,
  now: number,
  events: GameEvent[],
) {
  const deck = buildScumDeck(d.players, rules, rng);
  const hands: string[][] = Array.from({ length: d.players }, () => []);
  const startDeal =
    d.hand === 1 ? firstSeat % d.players : (d.prevOrder[d.prevOrder.length - 1] ?? 0);
  deck.forEach((card, idx) => {
    hands[(startDeal + idx) % d.players]?.push(card);
  });

  d.hands = hands.map((h) => sortScumHand(h, false));
  d.pile = [];
  d.passed = [];
  d.lockedSuits = null;
  d.revolution = false;
  d.decree = "normal";
  d.decreePicked = !rules.mastersDecree || d.hand === 1;
  d.finishedClean = [];
  d.fouledThisHand = [];
  d.swaps = [];
  d.lastClear = null;

  if (d.hand === 1) {
    beginPlay(d, rules, firstSeat, now, events);
    return;
  }

  // Hand 2+: build tax swaps from prevOrder
  const taxSpecs = buildTaxPairs(d.prevOrder, rules);
  const swaps: ScumSwapPair[] = [];

  for (const spec of taxSpecs) {
    const giverHand = d.hands[spec.giver] ?? [];
    const recHand = d.hands[spec.receiver] ?? [];
    const takeCount = Math.min(spec.count, Math.max(0, giverHand.length - 1));
    if (takeCount <= 0) continue;

    // Server auto-enforces Scum's highest cards moving to Master/Chief
    const taken = highestCards(giverHand, takeCount, false);
    const takenSet = new Set(taken);
    d.hands[spec.giver] = giverHand.filter((c) => !takenSet.has(c));
    d.hands[spec.receiver] = sortScumHand([...recHand, ...taken], false);

    if (rules.swapMode === "auto") {
      const returned = lowestCards(d.hands[spec.receiver] ?? [], takeCount, false);
      const retSet = new Set(returned);
      d.hands[spec.receiver] = sortScumHand(
        (d.hands[spec.receiver] ?? []).filter((c) => !retSet.has(c)),
        false,
      );
      d.hands[spec.giver] = sortScumHand([...(d.hands[spec.giver] ?? []), ...returned], false);
      swaps.push({
        receiver: spec.receiver,
        giver: spec.giver,
        count: takeCount,
        receivedCards: taken,
        returnedCards: returned,
      });
    } else {
      swaps.push({
        receiver: spec.receiver,
        giver: spec.giver,
        count: takeCount,
        receivedCards: taken,
        returnedCards: null,
      });
    }
  }

  d.swaps = swaps;
  const needsInteractiveSwap = swaps.some((sw) => sw.returnedCards === null);
  const needsDecree = rules.mastersDecree && !d.decreePicked;

  if (needsInteractiveSwap || needsDecree) {
    d.phase = "swap";
    d.phaseStartedAt = now;
    d.phaseEndsAt = now + SWAP_MS;
    events.push({ type: "swap_started", hand: d.hand, swaps: swaps.length });
  } else {
    beginPlay(d, rules, firstSeat, now, events);
  }
}

function nextActiveClockwise(d: ScumState, from: SeatIndex, skipCount = 0): SeatIndex {
  let skipped = 0;
  for (let step = 1; step <= d.players * 2; step++) {
    const s = (from + step) % d.players;
    if ((d.hands[s]?.length ?? 0) === 0) continue;
    if (skipped < skipCount) {
      skipped += 1;
      continue;
    }
    return s;
  }
  return from;
}

function activeSeats(d: ScumState): SeatIndex[] {
  const out: SeatIndex[] = [];
  for (let i = 0; i < d.players; i++) {
    if ((d.hands[i]?.length ?? 0) > 0) out.push(i);
  }
  return out;
}

function finishHand(d: ScumState, rules: ScumRules, now: number, events: GameEvent[]) {
  // Append whoever still holds cards (the natural last finisher), then fouled players (last fouler = Scum!).
  const remaining = activeSeats(d);
  const foulsReversed = [...d.fouledThisHand].reverse();
  const order: SeatIndex[] = [...d.finishedClean, ...remaining, ...foulsReversed];
  // Defensive completeness check: ensure every seat 0..players-1 appears exactly once.
  for (let i = 0; i < d.players; i++) {
    if (!order.includes(i)) order.push(i);
  }

  const foulSet = new Set(d.fouledThisHand);
  const pointsAwarded = Array<number>(d.players).fill(0);
  const prevMaster = d.prevOrder[0] ?? null;
  let streakSeat: SeatIndex | null = null;

  order.forEach((seat, pos) => {
    const basePts = foulSet.has(seat) ? 0 : d.players - pos;
    let total = basePts;
    const st = d.stats[seat];
    if (pos === 0) {
      if (st) {
        st.masterCount += 1;
        st.currentStreak = prevMaster === seat ? st.currentStreak + 1 : 1;
        if (st.currentStreak > st.bestStreak) st.bestStreak = st.currentStreak;
      }
      if (prevMaster === seat && d.hand > 1 && rules.matchMode === "points") {
        total += 1; // Throne Streak bonus!
        streakSeat = seat;
      }
    } else {
      if (st) st.currentStreak = 0;
      if (pos === d.players - 1 && st) st.scumCount += 1;
    }
    pointsAwarded[seat] = total;
    d.scores[seat] = (d.scores[seat] ?? 0) + total;
  });

  d.prevOrder = order;
  d.pile = [];
  d.passed = [];
  d.lockedSuits = null;
  d.lastSummary = {
    hand: d.hand,
    order,
    foulSeats: [...d.fouledThisHand],
    pointsAwarded,
    streakSeat,
  };

  events.push({
    type: "hand_ended",
    hand: d.hand,
    order,
    master: order[0],
    scum: order[order.length - 1],
    pointsAwarded,
    foulSeats: [...d.fouledThisHand],
  });

  const maxMasterWins = Math.max(...d.stats.map((st) => st.masterCount));
  const matchOver =
    rules.matchMode === "points"
      ? d.hand >= rules.hands
      : maxMasterWins >= rules.masterTarget || d.hand >= d.players * 4;

  if (matchOver) {
    d.phase = "ended";
    d.phaseStartedAt = now;
    d.phaseEndsAt = null;
    d.places = computeRanking(d);
    events.push({ type: "match_ended", places: d.places, scores: d.scores });
  } else {
    d.phase = "hand_end";
    d.phaseStartedAt = now;
    d.phaseEndsAt = now + HAND_END_MS;
  }
}

function maybeAdvanceOrClearTrick(
  d: ScumState,
  fromSeat: SeatIndex,
  skipActive: number,
  rules: ScumRules,
  now: number,
  events: GameEvent[],
) {
  const active = activeSeats(d);
  if (active.length <= 1) {
    finishHand(d, rules, now, events);
    return;
  }

  const leader = d.pile.at(-1)?.seat ?? fromSeat;
  const passedSet = new Set(d.passed);

  // Check if any active player OTHER than `leader` can still act (or if leader can lead cleanly)
  const eligibleOthers = active.filter((s) => s !== leader && !passedSet.has(s));
  if (eligibleOthers.length === 0) {
    // Everyone else passed — clear the pile!
    const nextLead = active.includes(leader) ? leader : nextActiveClockwise(d, leader);
    d.pile = [];
    d.passed = [];
    d.lockedSuits = null;
    d.turn = nextLead;
    d.phaseStartedAt = now;
    d.phaseEndsAt = now + effectiveTurnMs(rules, d);
    d.lastClear = { by: leader, reason: "pass", at: now };
    events.push({ type: "pile_cleared", by: leader, nextTurn: nextLead, reason: "pass" });
    return;
  }

  // Walk clockwise from `fromSeat`, skipping `skipActive` unpassed active seats (for Equal-Rank Skip)
  let skipped = 0;
  for (let step = 1; step <= d.players * 2; step++) {
    const candidate = (fromSeat + step) % d.players;
    if ((d.hands[candidate]?.length ?? 0) === 0) continue;
    if (passedSet.has(candidate)) continue;

    // If we wrapped all the way back to the pile leader, clear the pile!
    if (candidate === leader) {
      d.pile = [];
      d.passed = [];
      d.lockedSuits = null;
      d.turn = leader;
      d.phaseStartedAt = now;
      d.phaseEndsAt = now + effectiveTurnMs(rules, d);
      d.lastClear = { by: leader, reason: "pass", at: now };
      events.push({ type: "pile_cleared", by: leader, nextTurn: leader, reason: "pass" });
      return;
    }

    if (skipped < skipActive) {
      skipped += 1;
      events.push({ type: "seat_skipped", seat: candidate });
      continue;
    }

    d.turn = candidate;
    d.phaseStartedAt = now;
    d.phaseEndsAt = now + effectiveTurnMs(rules, d);
    return;
  }

  // Fallback clear
  const nextLead = active.includes(leader) ? leader : nextActiveClockwise(d, leader);
  d.pile = [];
  d.passed = [];
  d.lockedSuits = null;
  d.turn = nextLead;
  d.phaseStartedAt = now;
  d.phaseEndsAt = now + effectiveTurnMs(rules, d);
}

/** Pure Master & Scum (President) game engine (3–8 players). */
export const scum: GameDefinition<ScumState, ScumAction, ScumView, ScumRules> = {
  slug: "scum",
  minPlayers: 3,
  maxPlayers: 8,
  ruleSchema: scumRulesSchema,
  actionSchema: scumActionSchema,
  presets: {
    naija: scumNaija,
    chaos: scumChaos,
    quick: scumQuick,
    daifugo: scumDaifugo,
  },

  setup(players, { rng, rules, now }, first = 0) {
    const n = Math.min(8, Math.max(3, players));
    const state: ScumState = {
      players: n,
      hand: 1,
      phase: "play",
      phaseStartedAt: now,
      phaseEndsAt: now + rules.turnSeconds * 1000,
      hands: Array.from({ length: n }, () => []),
      turn: first % n,
      pile: [],
      passed: [],
      lockedSuits: null,
      revolution: false,
      decree: "normal",
      decreePicked: true,
      mustIncludeThreeClubs: false,
      finishedClean: [],
      fouledThisHand: [],
      prevOrder: [],
      swaps: [],
      scores: Array<number>(n).fill(0),
      lastSummary: null,
      lastClear: null,
      stats: Array.from({ length: n }, () => ({
        masterCount: 0,
        scumCount: 0,
        bombsPlayed: 0,
        revolutions: 0,
        burns: 0,
        currentStreak: 0,
        bestStreak: 0,
        fouls: 0,
      })),
      places: null,
    };
    dealNewHand(state, rules, rng, first, now, []);
    return state;
  },

  currentSeats(s) {
    if (s.phase === "ended" || s.phase === "hand_end") return [];
    if (s.phase === "swap") {
      const due = new Set<SeatIndex>();
      for (const sw of s.swaps) {
        if (sw.returnedCards === null) due.add(sw.receiver);
      }
      if (!s.decreePicked && s.prevOrder[0] !== undefined) {
        due.add(s.prevOrder[0]);
      }
      return [...due];
    }
    return [s.turn];
  },

  legalActions(s, seat, rules) {
    if (s.phase === "ended" || s.phase === "hand_end") return [];
    const hand = s.hands[seat] ?? [];
    if (s.phase === "swap") {
      const out: ScumAction[] = [];
      const sw = s.swaps.find((x) => x.receiver === seat && x.returnedCards === null);
      const isMaster = s.prevOrder[0] === seat;
      if (sw && hand.length >= sw.count) {
        const low = lowestCards(hand, sw.count, false);
        const high = highestCards(hand, sw.count, false);
        if (isMaster && rules.mastersDecree && !s.decreePicked) {
          out.push(
            { type: "return_tax", cards: low, decree: "normal" },
            { type: "return_tax", cards: low, decree: "revolution" },
            { type: "return_tax", cards: low, decree: "eight_clear" },
            { type: "return_tax", cards: high, decree: "blitz" },
          );
        } else {
          out.push({ type: "return_tax", cards: low });
          if (high.join(",") !== low.join(",")) out.push({ type: "return_tax", cards: high });
        }
      } else if (isMaster && rules.mastersDecree && !s.decreePicked) {
        out.push(
          { type: "set_decree", decree: "normal" },
          { type: "set_decree", decree: "revolution" },
          { type: "set_decree", decree: "eight_clear" },
          { type: "set_decree", decree: "blitz" },
        );
      }
      return out;
    }
    if (s.phase !== "play" || s.turn !== seat || hand.length === 0) return [];
    const plays: ScumAction[] = legalScumPlays(hand, {
      pile: s.pile,
      revolution: s.revolution,
      lockedSuits: s.lockedSuits,
      mustIncludeThreeClubs: s.mustIncludeThreeClubs,
      rules,
    }).map((cards) => ({ type: "play", cards }));
    if (s.pile.length > 0) plays.push({ type: "pass" });
    return plays;
  },

  apply(s, { seat, action }, { rng, rules, now }) {
    if (s.phase === "ended" || s.places) return err("GAME_OVER");
    const d = draft(s);
    const events: GameEvent[] = [];

    // Server autoAdvance from hand_end → next hand (swap or play)
    if (action.type === "advance") {
      if (d.phase !== "hand_end") return err("ILLEGAL_MOVE");
      d.hand += 1;
      dealNewHand(d, rules, rng, 0, now, events);
      return ok(d, events);
    }

    if (seat < 0 || seat >= d.players) return err("BAD_ACTION");

    // ── SWAP & MASTER'S DECREE PHASE ──
    if (d.phase === "swap") {
      const masterSeat = d.prevOrder[0];

      if (action.type === "set_decree") {
        if (!rules.mastersDecree || seat !== masterSeat) return err("NOT_YOUR_TURN");
        d.decree = action.decree;
        d.decreePicked = true;
        events.push({ type: "decree_set", seat, decree: action.decree });
        const allSwapsDone = d.swaps.every((sw) => sw.returnedCards !== null);
        if (allSwapsDone) beginPlay(d, rules, 0, now, events);
        return ok(d, events);
      }

      if (action.type === "return_tax") {
        const sw = d.swaps.find((x) => x.receiver === seat && x.returnedCards === null);
        if (!sw) return err("NOT_YOUR_TURN");
        if (action.cards.length !== sw.count) return err("ILLEGAL_MOVE");
        const unique = new Set(action.cards);
        if (unique.size !== action.cards.length) return err("ILLEGAL_MOVE");
        const myHand = d.hands[seat] ?? [];
        const handSet = new Set(myHand);
        for (const c of action.cards) {
          if (!handSet.has(c)) return err("NO_SUCH_CARD");
        }

        // Move chosen return cards from Master/Chief → Scum/Vice Scum
        d.hands[seat] = sortScumHand(
          myHand.filter((c) => !unique.has(c)),
          false,
        );
        d.hands[sw.giver] = sortScumHand([...(d.hands[sw.giver] ?? []), ...action.cards], false);
        sw.returnedCards = [...action.cards];
        events.push({ type: "tax_returned", receiver: seat, giver: sw.giver, count: sw.count });

        if (seat === masterSeat && rules.mastersDecree && action.decree) {
          d.decree = action.decree;
          d.decreePicked = true;
          events.push({ type: "decree_set", seat, decree: action.decree });
        }

        const allSwapsDone = d.swaps.every((x) => x.returnedCards !== null);
        if (allSwapsDone && d.decreePicked) {
          beginPlay(d, rules, 0, now, events);
        }
        return ok(d, events);
      }

      return err("ILLEGAL_MOVE");
    }

    // ── PLAY PHASE ──
    if (d.phase !== "play") return err("ILLEGAL_MOVE");
    if (d.turn !== seat) return err("NOT_YOUR_TURN");

    if (action.type === "pass") {
      if (d.pile.length === 0) return err("ILLEGAL_MOVE"); // Cannot pass when leading a fresh trick!
      if (rules.passMode === "hard" && !d.passed.includes(seat)) {
        d.passed.push(seat);
      }
      events.push({ type: "passed", seat });
      maybeAdvanceOrClearTrick(d, seat, 0, rules, now, events);
      return ok(d, events);
    }

    if (action.type === "play") {
      const hand = d.hands[seat] ?? [];
      const check = validateScumPlay(hand, action.cards, {
        pile: d.pile,
        revolution: d.revolution,
        lockedSuits: d.lockedSuits,
        mustIncludeThreeClubs: d.mustIncludeThreeClubs,
        rules,
      });
      if (!check.ok) return err("ILLEGAL_MOVE");

      const revBefore = d.revolution;
      const topNatBefore = topNaturalRank(revBefore);
      const eightClearActive = rules.eightClear || d.decree === "eight_clear";

      // Remove played cards from hand
      const playedSet = new Set(action.cards);
      d.hands[seat] = hand.filter((c) => !playedSet.has(c));
      d.mustIncludeThreeClubs = false;

      // Soft pass: playing clears you from passed (already empty in soft mode)
      d.pile.push({
        seat,
        cards: [...action.cards],
        rank: check.rank,
        count: check.count,
        isBomb: check.isBomb,
      });

      events.push({
        type: "cards_played",
        seat,
        cards: [...action.cards],
        rank: check.rank,
        count: check.count,
        isBomb: check.isBomb,
        isSuperTwo: check.isSuperTwo,
        isEqual: check.isEqual,
      });

      // Track stats
      const st = d.stats[seat];
      if (check.isBomb && st) st.bombsPlayed += 1;

      // Revolution toggle on 4+ of a kind
      if (rules.revolution && check.count >= 4 && check.rank !== 16) {
        d.revolution = !d.revolution;
        d.hands = d.hands.map((h) => sortScumHand(h, d.revolution));
        if (st) st.revolutions += 1;
        events.push({ type: "revolution", seat, active: d.revolution });
      }

      // Check Power-Card Foul if player just emptied their hand!
      const wentOut = (d.hands[seat]?.length ?? 0) === 0;
      const remainingAfter = activeSeats(d);
      if (wentOut) {
        const foul =
          rules.noPowerFinish &&
          remainingAfter.length >= 1 &&
          isPowerRank(check.rank, revBefore, eightClearActive);
        if (foul) {
          d.fouledThisHand.push(seat);
          if (st) st.fouls += 1;
          events.push({ type: "power_foul", seat, rank: check.rank });
        } else {
          d.finishedClean.push(seat);
          const pos = d.finishedClean.length - 1;
          events.push({
            type: "seat_finished",
            seat,
            place: pos,
            title: titleForPosition(pos, d.players, rules.titlePack),
          });
        }
      }

      // Did the hand just end (<= 1 player left with cards)?
      if (remainingAfter.length <= 1) {
        finishHand(d, rules, now, events);
        return ok(d, events);
      }

      // Check 4-in-a-row equal-rank burn
      let consecutiveSameRankCards = 0;
      for (let i = d.pile.length - 1; i >= 0; i--) {
        const entry = d.pile[i];
        if (!entry || entry.rank !== check.rank) break;
        consecutiveSameRankCards += entry.count;
      }
      const fourInRowBurn =
        rules.equalRankRule === "skip_burn" && check.isEqual && consecutiveSameRankCards >= 4;

      // Determine instant Burn / Pile Clear
      const burnReason: "bomb" | "eight" | "four_row" | "burn" | null = check.isBomb
        ? "bomb"
        : eightClearActive && check.rank === 8
          ? "eight"
          : fourInRowBurn
            ? "four_row"
            : check.rank === 16 || (rules.twosBurn && check.rank === topNatBefore)
              ? "burn"
              : null;

      if (burnReason) {
        if (st) st.burns += 1;
        const nextLead = wentOut ? nextActiveClockwise(d, seat) : seat;
        d.pile = [];
        d.passed = [];
        d.lockedSuits = null;
        d.turn = nextLead;
        d.phaseStartedAt = now;
        d.phaseEndsAt = now + effectiveTurnMs(rules, d);
        d.lastClear = { by: seat, reason: burnReason, at: now };
        events.push({ type: "pile_cleared", by: seat, nextTurn: nextLead, reason: burnReason });
        return ok(d, events);
      }

      // Check Suit Lock activation (2 consecutive non-joker plays with identical sorted suit multiset)
      if (rules.suitLock && !d.lockedSuits && d.pile.length >= 2) {
        const prev = d.pile[d.pile.length - 2];
        const curr = d.pile[d.pile.length - 1];
        if (prev && curr && prev.rank !== 16 && curr.rank !== 16) {
          const s1 = suitSignature(prev.cards);
          const s2 = suitSignature(curr.cards);
          if (s1 && s1 === s2) {
            d.lockedSuits = s2;
            events.push({ type: "suit_locked", suits: s2 });
          }
        }
      }

      // Equal-rank Skip skips 1 next unpassed active seat
      const skipCount = check.isEqual && rules.equalRankRule !== "off" ? 1 : 0;
      maybeAdvanceOrClearTrick(d, seat, skipCount, rules, now, events);
      return ok(d, events);
    }

    return err("ILLEGAL_MOVE");
  },

  timeoutAction(s, seat, rules) {
    const hand = s.hands[seat] ?? [];
    if (s.phase === "swap") {
      const sw = s.swaps.find((x) => x.receiver === seat && x.returnedCards === null);
      const isMaster = s.prevOrder[0] === seat;
      if (sw) {
        return {
          type: "return_tax",
          cards: lowestCards(hand, sw.count, false),
          ...(isMaster && rules.mastersDecree && !s.decreePicked
            ? { decree: "normal" as const }
            : {}),
        };
      }
      if (isMaster && rules.mastersDecree && !s.decreePicked) {
        return { type: "set_decree", decree: "normal" };
      }
      return { type: "pass" };
    }
    if (s.pile.length > 0) return { type: "pass" };
    // Leading on timeout: play the lowest legal card (respecting 3♣ on Hand 1!)
    const legal = legalScumPlays(hand, {
      pile: [],
      revolution: s.revolution,
      lockedSuits: null,
      mustIncludeThreeClubs: s.mustIncludeThreeClubs,
      rules,
    });
    return { type: "play", cards: legal[0] ?? lowestCards(hand, 1, s.revolution) };
  },

  autoAdvance(s) {
    if (s.phase === "hand_end" && !s.places) {
      return { seat: 0, action: { type: "advance" }, afterMs: HAND_END_MS };
    }
    return null;
  },

  turnDeadline(s, seat) {
    if (!this.currentSeats(s).includes(seat)) return null;
    return s.phaseEndsAt;
  },

  timeoutCounts(s) {
    return s.phase === "play";
  },

  botThinkMs(s) {
    if (s.phase === "swap") return [900, 1600];
    return [650, 1300];
  },

  view(s, viewer): ScumView {
    const you = viewer === "spectator" ? null : viewer;
    return {
      players: s.players,
      hand: s.hand,
      phase: s.phase,
      phaseStartedAt: s.phaseStartedAt,
      phaseEndsAt: s.phaseEndsAt,
      you,
      // STRICT HIDDEN INFO: ONLY send the viewer's own hand (spectators receive []).
      myHand: you !== null ? [...(s.hands[you] ?? [])] : [],
      handCounts: s.hands.map((h) => h.length),
      turn: s.turn,
      pile: s.pile.map((p) => ({ ...p, cards: [...p.cards] })),
      passed: [...s.passed],
      lockedSuits: s.lockedSuits,
      revolution: s.revolution,
      decree: s.decree,
      decreePicked: s.decreePicked,
      mustIncludeThreeClubs: s.mustIncludeThreeClubs,
      finishedClean: [...s.finishedClean],
      fouledThisHand: [...s.fouledThisHand],
      prevOrder: [...s.prevOrder],
      // Swap cards are ONLY revealed to the receiver or giver of that swap!
      swaps: s.swaps.map((sw) => {
        const involved = you === sw.receiver || you === sw.giver;
        return {
          receiver: sw.receiver,
          giver: sw.giver,
          count: sw.count,
          done: sw.returnedCards !== null,
          receivedCards: involved ? [...sw.receivedCards] : null,
          returnedCards: involved && sw.returnedCards ? [...sw.returnedCards] : null,
        };
      }),
      scores: [...s.scores],
      lastSummary: s.lastSummary,
      lastClear: s.lastClear,
      stats: s.stats,
      places: s.places,
    };
  },

  isOver: (s) => s.places !== null,
  ranking: (s) => s.places ?? [],

  bots: {
    easy: (s, seat, rules, rng) => scumBotAction(s, seat, rules, "easy", rng),
    medium: (s, seat, rules, rng) => scumBotAction(s, seat, rules, "medium", rng),
    hard: (s, seat, rules, rng) => scumBotAction(s, seat, rules, "hard", rng),
  },
};

export {
  buildScumDeck,
  cardStrength,
  deckCountFor,
  groupHandByRank,
  highestCards,
  isPowerRank,
  legalScumPlays,
  lowestCards,
  parseScumCard,
  pickMatchingSuits,
  rankLabel,
  sortScumHand,
  suitSignature,
  topNaturalRank,
  validateScumPlay,
} from "./deck";
export {
  banterText,
  SCUM_BANTER,
  SCUM_DECREES,
  scumChaos,
  scumDaifugo,
  scumNaija,
  scumQuick,
  tierForPosition,
  titleForPosition,
  titleForTier,
} from "./rules";
export { scumActionSchema, scumRulesSchema } from "./schemas";
export { SCUM_BANTER_IDS } from "./types";
export type {
  ScumAction,
  ScumBanterId,
  ScumDeckOption,
  ScumDecree,
  ScumEqualRank,
  ScumFirstLead,
  ScumHandSummary,
  ScumMatchMode,
  ScumNextLead,
  ScumPassMode,
  ScumPhase,
  ScumPileEntry,
  ScumRules,
  ScumState,
  ScumStats,
  ScumSwapMode,
  ScumSwapPair,
  ScumTaxLevel,
  ScumTitlePack,
  ScumView,
} from "./types";
export type { ParsedScumCard, PlayCheckInput, ScumSuit, ValidatedPlay } from "./deck";
export type { RankTier } from "./rules";

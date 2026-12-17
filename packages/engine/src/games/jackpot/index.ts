import { err, ok } from "../../result";
import type { GameDefinition, GameEvent, Rng, SeatIndex } from "../../types";
import { jackpotBotAction, jackpotBotReply } from "./bots";
import { buildDeck, hasFourOfAKind } from "./deck";
import { jackpotChaos, jackpotKemps, jackpotNaija, jackpotQuick } from "./rules";
import { jackpotActionSchema, jackpotRulesSchema } from "./schemas";
import {
  allowedBuiltInSignals,
  isSignalAllowed,
  PAIR_NAMES,
  partnerOf,
  teamOf,
  teamSeats,
} from "./signals";
import type {
  JackpotAction,
  JackpotReveal,
  JackpotRules,
  JackpotState,
  JackpotTeamSign,
  JackpotView,
} from "./types";

const FIRST_HUDDLE_MS = 12_000;
const SWAP_HUDDLE_MS = 8_000;
const REVEAL_MS = 3_200;

function draft(s: JackpotState): JackpotState {
  return {
    ...s,
    scores: [...s.scores],
    hands: s.hands.map((h) => [...h]),
    center: [...s.center],
    stock: [...s.stock],
    discard: [...s.discard],
    flushVotes: [...s.flushVotes],
    pendingPass: [...s.pendingPass],
    lastReceived: [...s.lastReceived],
    teamSigns: s.teamSigns.map((ts) => ({ ...ts, lockedSeats: [...ts.lockedSeats] })),
    huddleTeams: [...s.huddleTeams],
    recentTells: s.recentTells.map((t) => ({ ...t })),
    observedWins: s.observedWins.map((w) => ({ team: w.team, signals: [...w.signals] })),
    signaledThisRound: [...s.signaledThisRound],
    suspectsUsed: [...s.suspectsUsed],
    suspectLockedUntil: [...s.suspectLockedUntil],
    suspectRoundLocked: [...s.suspectRoundLocked],
    reveal: s.reveal
      ? {
          ...s.reveal,
          shownHands: s.reveal.shownHands.map((sh) => ({ ...sh, cards: [...sh.cards] })),
          scoreDeltas: [...s.reveal.scoreDeltas],
        }
      : null,
    stats: s.stats.map((st) => ({ ...st })),
    places: s.places ? s.places.map((g) => [...g]) : null,
  };
}

function computeRanking(s: JackpotState): SeatIndex[][] {
  const teams = Array.from({ length: s.pairs }, (_, t) => t);
  teams.sort((a, b) => {
    const scoreDiff = (s.scores[b] ?? 0) - (s.scores[a] ?? 0);
    if (scoreDiff !== 0) return scoreDiff;
    const [a1, a2] = teamSeats(a, s.players);
    const [b1, b2] = teamSeats(b, s.players);
    const jDiff =
      (s.stats[b1]?.jackpots ?? 0) +
      (s.stats[b2]?.jackpots ?? 0) -
      ((s.stats[a1]?.jackpots ?? 0) + (s.stats[a2]?.jackpots ?? 0));
    if (jDiff !== 0) return jDiff;
    return (
      (s.stats[b1]?.catches ?? 0) +
      (s.stats[b2]?.catches ?? 0) -
      ((s.stats[a1]?.catches ?? 0) + (s.stats[a2]?.catches ?? 0))
    );
  });

  const groups: SeatIndex[][] = [];
  for (const t of teams) {
    const seats = teamSeats(t, s.players);
    const prev = groups.at(-1);
    const prevTeam = prev ? teamOf(prev[0] ?? 0, s.players) : null;
    if (prev && prevTeam !== null && (s.scores[t] ?? 0) === (s.scores[prevTeam] ?? 0)) {
      prev.push(...seats);
    } else {
      groups.push([...seats]);
    }
  }
  return groups;
}

function dealRoundHands(d: JackpotState, rules: JackpotRules, rng: Rng) {
  let hands: string[][] = [];
  let center: string[] = [];
  let stock: string[] = [];

  for (let attempt = 0; attempt < 10; attempt++) {
    const deck = buildDeck(d.players, rules.deck, rules.passMode, rules.wildWhot, rng);
    hands = Array.from({ length: d.players }, () => [] as string[]);
    for (let i = 0; i < d.players; i++) {
      hands[i] = deck.splice(0, 4);
    }
    if (rules.passMode === "relay" && deck.length > 0) {
      hands[d.holder]?.push(deck.shift() as string);
    }
    if (rules.passMode === "center_swap") {
      center = deck.splice(0, 4);
      stock = deck;
    } else {
      center = [];
      stock = [];
    }
    // Avoid dealing someone an instant 4-of-a-kind before any passing happens!
    if (!hands.some((h) => hasFourOfAKind(h))) break;
  }

  d.hands = hands;
  d.center = center;
  d.stock = stock;
  d.discard = [];
  d.flushVotes = [];
  d.pendingPass = Array<string | null>(d.players).fill(null);
  d.lastReceived = Array<string | null>(d.players).fill(null);
  d.roundPasses = 0;
  d.recentTells = [];
  d.signaledThisRound = Array<boolean>(d.players).fill(false);
  d.suspectsUsed = Array<number>(d.pairs).fill(0);
  d.suspectLockedUntil = Array<number | null>(d.pairs).fill(null);
  d.suspectRoundLocked = Array<boolean>(d.pairs).fill(false);
}

function startPlayPhase(
  d: JackpotState,
  rules: JackpotRules,
  rng: Rng,
  now: number,
  events: GameEvent[],
) {
  d.phase = "play";
  d.phaseStartedAt = now;
  d.phaseEndsAt = now + rules.turnSeconds * 1000;
  d.reveal = null;
  d.huddleTeams = [];
  d.direction = rules.alternateDirection && d.round % 2 === 1 ? -1 : 1;
  d.holder = (d.starter + d.round) % d.players;
  dealRoundHands(d, rules, rng);
  events.push({
    type: "round_start",
    round: d.round + 1,
    holder: d.holder,
    direction: d.direction,
  });
}

function openHuddle(
  d: JackpotState,
  teams: number[],
  durationMs: number,
  now: number,
  events: GameEvent[],
) {
  d.phase = "huddle";
  d.phaseStartedAt = now;
  d.phaseEndsAt = now + durationMs;
  d.huddleTeams = [...teams];
  d.reveal = null;
  for (const t of teams) {
    const ts = d.teamSigns[t];
    if (ts) {
      ts.lockedSeats = [];
      ts.proposedBy = null;
    }
  }
  events.push({ type: "huddle_open", teams });
}

function applyTeamDelta(
  d: JackpotState,
  team: number,
  delta: number,
  rules: JackpotRules,
  viaJackpot: boolean,
): number {
  const before = d.scores[team] ?? 0;
  let next = Math.max(0, before + delta);
  if (rules.winOnJackpotOnly && !viaJackpot && next >= rules.targetScore) {
    next = Math.min(next, rules.targetScore - 1);
  } else {
    next = Math.min(rules.targetScore, next);
  }
  d.scores[team] = next;
  return next - before;
}

function finishRoundToReveal(
  d: JackpotState,
  reveal: JackpotReveal,
  rules: JackpotRules,
  now: number,
  events: GameEvent[],
) {
  d.reveal = reveal;
  d.totalRounds += 1;
  d.round += 1;

  // Check for winner OR safety round cap!
  const winnerTeam = d.scores.findIndex((sc) => sc >= rules.targetScore);
  const maxRounds = rules.targetScore * 6;
  if (winnerTeam >= 0 || d.totalRounds >= maxRounds) {
    d.phase = "ended";
    d.phaseEndsAt = null;
    d.places = computeRanking(d);
    events.push({ type: "call_resolved", ...reveal });
    events.push({ type: "game_over" });
    return;
  }

  d.phase = "reveal";
  d.phaseStartedAt = now;
  d.phaseEndsAt = null;
  events.push({ type: "call_resolved", ...reveal });
}

function canTeamSuspectNow(
  d: JackpotState,
  team: number,
  rules: JackpotRules,
  now: number,
): boolean {
  if (d.suspectRoundLocked[team]) return false;
  const until = d.suspectLockedUntil[team];
  if (until !== null && until !== undefined && now < until) return false;
  if (rules.suspectLimit > 0 && (d.suspectsUsed[team] ?? 0) >= rules.suspectLimit) return false;
  return true;
}

function shouldHuddleNext(reveal: JackpotReveal, d: JackpotState, rules: JackpotRules): number[] {
  if (rules.huddleFrequency === "never") return [];
  if (rules.huddleFrequency === "every_round") {
    return Array.from({ length: d.pairs }, (_, i) => i);
  }
  if (rules.huddleFrequency === "every_two") {
    return d.round > 0 && d.round % 2 === 0 ? Array.from({ length: d.pairs }, (_, i) => i) : [];
  }
  // "caught" (default): open quick Sign-Swap Huddle for the caught pair!
  if (reveal.nextHuddle && reveal.targetTeam !== null) {
    return [reveal.targetTeam];
  }
  return [];
}

function recordObservedWin(d: JackpotState, team: number) {
  const [s1, s2] = teamSeats(team, d.players);
  const sigs = [
    ...new Set(
      d.recentTells
        .filter((t) => t.seat === s1 || t.seat === s2)
        .slice(-4)
        .map((t) => t.signal),
    ),
  ];
  if (sigs.length > 0) {
    d.observedWins = [...d.observedWins.slice(-12), { team, signals: sigs }];
  }
}

function flushCenter(d: JackpotState, rng: Rng, events: GameEvent[]) {
  d.discard.push(...d.center);
  d.center = [];
  if (d.stock.length < 4 && d.discard.length > 0) {
    d.stock.push(...rng.shuffle(d.discard));
    d.discard = [];
  }
  d.center = d.stock.splice(0, 4);
  d.flushVotes = [];
  events.push({ type: "center_flushed" });
}

export const jackpot: GameDefinition<JackpotState, JackpotAction, JackpotView, JackpotRules> = {
  slug: "jackpot",
  minPlayers: 4,
  maxPlayers: 8,
  presets: {
    naija: jackpotNaija,
    quick: jackpotQuick,
    kemps: jackpotKemps,
    chaos: jackpotChaos,
  },
  ruleSchema: jackpotRulesSchema,
  actionSchema: jackpotActionSchema,

  setup(rawPlayers, { rules, rng, now }, first = 0) {
    // Jackpot is strictly a pairs game: normalize to 4, 6, or 8.
    const players = rawPlayers >= 7 ? 8 : rawPlayers >= 5 ? 6 : 4;
    const pairs = players / 2;
    const pool = allowedBuiltInSignals(rules.signalPool);

    const teamSigns: JackpotTeamSign[] = Array.from({ length: pairs }, (_, t) => {
      const defReal = pool[t % pool.length]?.id ?? "wink";
      const defFake =
        rules.fakeSignSlot && pool.length > 1 ? (pool[(t + 1) % pool.length]?.id ?? null) : null;
      return {
        realSign: defReal,
        fakeSign: defFake,
        customWord: null,
        proposedBy: null,
        lockedSeats: [],
      };
    });

    const s: JackpotState = {
      players,
      pairs,
      round: 0,
      phase: "huddle",
      phaseStartedAt: now,
      phaseEndsAt: now + FIRST_HUDDLE_MS,
      scores: Array<number>(pairs).fill(0),
      direction: 1,
      holder: first % players,
      starter: first % players,
      hands: Array.from({ length: players }, () => []),
      center: [],
      stock: [],
      discard: [],
      flushVotes: [],
      pendingPass: Array<string | null>(players).fill(null),
      lastReceived: Array<string | null>(players).fill(null),
      roundPasses: 0,
      totalRounds: 0,
      teamSigns,
      huddleTeams: Array.from({ length: pairs }, (_, i) => i),
      recentTells: [],
      tellSeq: 0,
      observedWins: [],
      signaledThisRound: Array<boolean>(players).fill(false),
      suspectsUsed: Array<number>(pairs).fill(0),
      suspectLockedUntil: Array<number | null>(pairs).fill(null),
      suspectRoundLocked: Array<boolean>(pairs).fill(false),
      reveal: null,
      stats: Array.from({ length: players }, () => ({
        jackpots: 0,
        catches: 0,
        bluffs: 0,
        falseCalls: 0,
      })),
      places: null,
    };

    dealRoundHands(s, rules, rng);
    return s;
  },

  currentSeats(s) {
    if (s.places || s.phase === "ended" || s.phase === "reveal") return [];
    if (s.phase === "huddle") {
      const out: SeatIndex[] = [];
      for (const team of s.huddleTeams) {
        const ts = s.teamSigns[team];
        for (const seat of teamSeats(team, s.players)) {
          if (!ts?.lockedSeats.includes(seat)) out.push(seat);
        }
      }
      return out;
    }
    if (s.phase === "play") {
      if (
        s.pendingPass.length === s.players &&
        s.hands.every((h) => h.length === 4) &&
        s.center.length === 0
      ) {
        // Simultaneous mode: seats that haven't locked a pass pick yet.
        return Array.from({ length: s.players }, (_, i) => i).filter(
          (seat) => s.pendingPass[seat] === null,
        );
      }
      return [s.holder];
    }
    return [];
  },

  legalActions(s, seat, rules) {
    if (s.places || s.phase === "ended" || s.phase === "reveal") return [];
    if (seat < 0 || seat >= s.players) return [];

    if (s.phase === "huddle") {
      const team = teamOf(seat, s.players);
      if (!s.huddleTeams.includes(team)) return [];
      const ts = s.teamSigns[team];
      if (ts?.lockedSeats.includes(seat)) return [];
      const pool = allowedBuiltInSignals(rules.signalPool);
      const out: JackpotAction[] = [{ type: "lock_huddle" }];
      for (const sig of pool.slice(0, 6)) {
        out.push({ type: "set_huddle", realSign: sig.id });
      }
      return out;
    }

    // Play phase:
    const out: JackpotAction[] = [];
    const myTeam = teamOf(seat, s.players);
    const myHand = s.hands[seat] ?? [];

    // Card flow actions for waiting seats:
    if (rules.passMode === "relay" && s.holder === seat) {
      const blocked = rules.noPassBack ? s.lastReceived[seat] : null;
      const cards = blocked && myHand.length > 1 ? myHand.filter((c) => c !== blocked) : myHand;
      for (const card of cards) out.push({ type: "pass", card });
    } else if (rules.passMode === "simultaneous" && s.pendingPass[seat] === null) {
      for (const card of myHand) out.push({ type: "pass", card });
    } else if (rules.passMode === "center_swap" && s.holder === seat) {
      for (const handCard of myHand) {
        for (let ci = 0; ci < s.center.length; ci++) {
          out.push({ type: "swap_center", handCard, centerIndex: ci });
        }
      }
      out.push({ type: "vote_flush" });
    }

    // Any player may call Jackpot, Double Jackpot, Suspect, or send a tell anytime during play!
    out.push({ type: "call_jackpot" });
    if (rules.doubleJackpot) out.push({ type: "call_jackpot", double: true });

    if (canTeamSuspectNow(s, myTeam, rules, s.phaseStartedAt)) {
      for (let opp = 0; opp < s.players; opp++) {
        if (teamOf(opp, s.players) !== myTeam) {
          out.push({ type: "call_suspect", targetSeat: opp });
        }
      }
    }

    const pool = allowedBuiltInSignals(rules.signalPool);
    if (pool[0]) out.push({ type: "signal", signal: pool[0].id });

    return out;
  },

  apply(s, { seat, action }, { rules, rng, now }) {
    if (s.places || s.phase === "ended") return err("GAME_OVER");
    const d = draft(s);
    const events: GameEvent[] = [];

    // Server autoAdvance from reveal → next huddle or next round play.
    if (action.type === "advance") {
      if (d.phase !== "reveal") return err("ILLEGAL_MOVE");
      const nextTeams = d.reveal ? shouldHuddleNext(d.reveal, d, rules) : [];
      if (nextTeams.length > 0) {
        openHuddle(d, nextTeams, SWAP_HUDDLE_MS, now, events);
      } else {
        startPlayPhase(d, rules, rng, now, events);
      }
      return ok(d, events);
    }

    if (seat < 0 || seat >= d.players) return err("BAD_ACTION");
    const myTeam = teamOf(seat, d.players);

    // ── HUDDLE PHASE ──
    if (d.phase === "huddle") {
      if (!d.huddleTeams.includes(myTeam)) return err("NOT_YOUR_TURN");
      const ts = d.teamSigns[myTeam];
      if (!ts) return err("ILLEGAL_MOVE");

      if (action.type === "set_huddle") {
        if (!isSignalAllowed(action.realSign, rules)) return err("NOT_ALLOWED");
        if (action.realSign === "custom") {
          const word = action.customWord?.trim() ?? "";
          if (!rules.customWord || word.length < 2) return err("BAD_ACTION");
          ts.customWord = word.slice(0, 24);
        } else {
          ts.customWord = null;
        }
        ts.realSign = action.realSign;
        if (action.fakeSign !== undefined) {
          if (action.fakeSign === null) {
            ts.fakeSign = null;
          } else if (
            rules.fakeSignSlot &&
            action.fakeSign !== action.realSign &&
            isSignalAllowed(action.fakeSign, rules)
          ) {
            ts.fakeSign = action.fakeSign;
          }
        }
        ts.proposedBy = seat;
        // Proposing a new sign resets lock to just the proposer so partner can review/confirm.
        ts.lockedSeats = [seat];
        events.push({ type: "huddle_updated", team: myTeam });
        return ok(d, events);
      }

      if (action.type === "lock_huddle") {
        if (!ts.lockedSeats.includes(seat)) ts.lockedSeats.push(seat);
        events.push({ type: "huddle_locked", seat, team: myTeam });
        // Once every seat in huddleTeams has locked in, begin play!
        const allLocked = d.huddleTeams.every((t) => {
          const tSign = d.teamSigns[t];
          return teamSeats(t, d.players).every((x) => tSign?.lockedSeats.includes(x));
        });
        if (allLocked) {
          startPlayPhase(d, rules, rng, now, events);
        }
        return ok(d, events);
      }

      return err("ILLEGAL_MOVE");
    }

    if (d.phase !== "play") return err("ILLEGAL_MOVE");

    // ── LIVE SIGNAL / TELL / BANTER / CARD FIDGET (any seat, anytime during play) ──
    if (action.type === "signal") {
      if (!isSignalAllowed(action.signal, rules)) return err("NOT_ALLOWED");
      const text = action.signal === "custom" ? action.text?.trim().slice(0, 40) : undefined;
      if (action.signal === "custom" && !text) return err("BAD_ACTION");
      d.tellSeq += 1;
      const tell = { id: d.tellSeq, seat, signal: action.signal, text, at: now };
      d.recentTells = [...d.recentTells.slice(-19), tell];
      d.signaledThisRound[seat] = true;
      const st = d.stats[seat];
      if (st && !hasFourOfAKind(d.hands[seat] ?? [])) {
        st.bluffs += 1;
      }
      events.push({ type: "tell", seat, signal: action.signal, text, at: now });
      return ok(d, events);
    }

    // ── CALL "JACKPOT!" OR "DOUBLE JACKPOT!" (any seat, anytime during play) ──
    if (action.type === "call_jackpot") {
      const partner = partnerOf(seat, d.players);
      const myHand = d.hands[seat] ?? [];
      const partnerHand = d.hands[partner] ?? [];
      const partnerHas = hasFourOfAKind(partnerHand);
      const myHas = hasFourOfAKind(myHand);
      const wantDouble = !!action.double && rules.doubleJackpot;

      const deltas = Array<number>(d.pairs).fill(0);

      if (wantDouble && myHas && partnerHas) {
        deltas[myTeam] = applyTeamDelta(d, myTeam, 2, rules, true);
        const st = d.stats[seat];
        if (st) st.jackpots += 2;
        recordObservedWin(d, myTeam);
        finishRoundToReveal(
          d,
          {
            kind: "double_jackpot",
            callerSeat: seat,
            callerTeam: myTeam,
            targetSeat: partner,
            targetTeam: myTeam,
            shownHands: [
              { seat, cards: myHand, hasFour: true },
              { seat: partner, cards: partnerHand, hasFour: true },
            ],
            scoreDeltas: deltas,
            headline: "DOUBLE JACKPOT! +2",
            detail: `${PAIR_NAMES[myTeam] ?? "Pair"} both hit four of a kind!`,
            nextHuddle: false,
          },
          rules,
          now,
          events,
        );
        return ok(d, events);
      }

      const validSingle = partnerHas || (rules.selfJackpot && myHas);
      if (validSingle && !wantDouble) {
        deltas[myTeam] = applyTeamDelta(d, myTeam, 1, rules, true);
        const st = d.stats[seat];
        if (st) st.jackpots += 1;
        recordObservedWin(d, myTeam);
        const winningSeat = partnerHas ? partner : seat;
        finishRoundToReveal(
          d,
          {
            kind: "jackpot",
            callerSeat: seat,
            callerTeam: myTeam,
            targetSeat: winningSeat,
            targetTeam: myTeam,
            shownHands: [{ seat: winningSeat, cards: d.hands[winningSeat] ?? [], hasFour: true }],
            scoreDeltas: deltas,
            headline: "JACKPOT! +1",
            detail: `${PAIR_NAMES[myTeam] ?? "Pair"} nailed four of a kind!`,
            nextHuddle: false,
          },
          rules,
          now,
          events,
        );
        return ok(d, events);
      }

      // False Jackpot!
      const st = d.stats[seat];
      if (st) st.falseCalls += 1;
      if (rules.falseJackpot === "caller_minus") {
        deltas[myTeam] = applyTeamDelta(d, myTeam, -1, rules, false);
      } else {
        for (let t = 0; t < d.pairs; t++) {
          if (t !== myTeam) deltas[t] = applyTeamDelta(d, t, 1, rules, false);
        }
      }
      finishRoundToReveal(
        d,
        {
          kind: "false_jackpot",
          callerSeat: seat,
          callerTeam: myTeam,
          targetSeat: partner,
          targetTeam: myTeam,
          shownHands: [
            { seat: partner, cards: partnerHand, hasFour: partnerHas },
            ...(wantDouble ? [{ seat, cards: myHand, hasFour: myHas }] : []),
          ],
          scoreDeltas: deltas,
          headline: "FALSE JACKPOT!",
          detail:
            rules.falseJackpot === "caller_minus"
              ? `${PAIR_NAMES[myTeam] ?? "Pair"} called too early (−1).`
              : `${PAIR_NAMES[myTeam] ?? "Pair"} misfired — rivals gain +1.`,
          nextHuddle: false,
        },
        rules,
        now,
        events,
      );
      return ok(d, events);
    }

    // ── CALL "SUSPECT!" (any seat, anytime during play) ──
    if (action.type === "call_suspect") {
      const target = action.targetSeat;
      if (target < 0 || target >= d.players) return err("BAD_ACTION");
      const targetTeam = teamOf(target, d.players);
      if (targetTeam === myTeam) return err("ILLEGAL_MOVE");
      if (!canTeamSuspectNow(d, myTeam, rules, now)) return err("NOT_ALLOWED");

      d.suspectsUsed[myTeam] = (d.suspectsUsed[myTeam] ?? 0) + 1;
      const [ts1, ts2] = teamSeats(targetTeam, d.players);
      const checkedSeats = rules.suspectMode === "pair" ? [ts1, ts2] : [target];
      const shownHands = checkedSeats.map((x) => {
        const hand = d.hands[x] ?? [];
        return { seat: x, cards: hand, hasFour: hasFourOfAKind(hand) };
      });
      const caught = shownHands.some(
        (sh) => sh.hasFour && (!rules.strictSignalOnly || !!d.signaledThisRound[sh.seat]),
      );

      const deltas = Array<number>(d.pairs).fill(0);

      if (caught) {
        const st = d.stats[seat];
        if (st) st.catches += 1;
        if (rules.correctSuspect === "caller_plus") {
          deltas[myTeam] = applyTeamDelta(d, myTeam, 1, rules, false);
        } else if (rules.correctSuspect === "caught_minus") {
          deltas[targetTeam] = applyTeamDelta(d, targetTeam, -1, rules, false);
        }
        finishRoundToReveal(
          d,
          {
            kind: "suspect_caught",
            callerSeat: seat,
            callerTeam: myTeam,
            targetSeat: target,
            targetTeam,
            shownHands,
            scoreDeltas: deltas,
            headline: "CAUGHT RED-HANDED!",
            detail:
              rules.correctSuspect === "caller_plus"
                ? `${PAIR_NAMES[myTeam] ?? "Pair"} spotted the set (+1).`
                : rules.correctSuspect === "caught_minus"
                  ? `${PAIR_NAMES[targetTeam] ?? "Pair"} caught (−1) and hand cut!`
                  : `Hand cut! Fresh deal coming up.`,
            nextHuddle: true,
          },
          rules,
          now,
          events,
        );
        return ok(d, events);
      }

      // Wrong Suspect (False Alarm)!
      const st = d.stats[seat];
      if (st) st.falseCalls += 1;

      if (rules.wrongSuspectCooldown === -1 || rules.wrongSuspect === "round_lockout") {
        d.suspectRoundLocked[myTeam] = true;
      } else if (rules.wrongSuspectCooldown > 0) {
        d.suspectLockedUntil[myTeam] = now + rules.wrongSuspectCooldown * 1000;
      }

      if (rules.wrongSuspect === "caller_minus") {
        deltas[myTeam] = applyTeamDelta(d, myTeam, -1, rules, false);
      } else if (rules.wrongSuspect === "accused_plus") {
        deltas[targetTeam] = applyTeamDelta(d, targetTeam, 1, rules, false);
      }

      // Wrong Suspect with round_lockout keeps the round playing; score penalties reveal & reset!
      if (rules.wrongSuspect === "round_lockout") {
        events.push({
          type: "suspect_wrong_continue",
          callerSeat: seat,
          targetSeat: target,
        });
        return ok(d, events);
      }

      finishRoundToReveal(
        d,
        {
          kind: "suspect_wrong",
          callerSeat: seat,
          callerTeam: myTeam,
          targetSeat: target,
          targetTeam,
          shownHands,
          scoreDeltas: deltas,
          headline: "FALSE ALARM!",
          detail:
            rules.wrongSuspect === "caller_minus"
              ? `No 4-of-a-kind — ${PAIR_NAMES[myTeam] ?? "Pair"} loses 1.`
              : `No 4-of-a-kind — ${PAIR_NAMES[targetTeam] ?? "Pair"} gains +1.`,
          nextHuddle: false,
        },
        rules,
        now,
        events,
      );
      return ok(d, events);
    }

    // ── CARD FLOW: RELAY PASS ──
    if (action.type === "pass" && rules.passMode === "relay") {
      if (d.holder !== seat) return err("NOT_YOUR_TURN");
      const hand = d.hands[seat];
      if (!hand) return err("ILLEGAL_MOVE");
      const idx = hand.indexOf(action.card);
      if (idx < 0) return err("NO_SUCH_CARD");
      if (rules.noPassBack && d.lastReceived[seat] === action.card && hand.length > 1) {
        return err("NOT_ALLOWED");
      }

      hand.splice(idx, 1);
      const nextSeat = (seat + d.direction + d.players) % d.players;
      d.hands[nextSeat]?.push(action.card);
      d.lastReceived[nextSeat] = action.card;
      d.lastReceived[seat] = null;
      d.holder = nextSeat;
      d.roundPasses += 1;
      d.phaseStartedAt = now;
      d.phaseEndsAt = now + rules.turnSeconds * 1000;
      events.push({ type: "card_passed", from: seat, to: nextSeat });

      if (d.roundPasses >= d.players * 14) {
        finishRoundToReveal(
          d,
          {
            kind: "deadlock_reshuffle",
            callerSeat: seat,
            callerTeam: myTeam,
            targetSeat: null,
            targetTeam: null,
            shownHands: [],
            scoreDeltas: Array<number>(d.pairs).fill(0),
            headline: "DEADLOCK — FRESH DEAL",
            detail: "Nobody called Jackpot — reshuffling the deck.",
            nextHuddle: false,
          },
          rules,
          now,
          events,
        );
      }
      return ok(d, events);
    }

    // ── CARD FLOW: SIMULTANEOUS 1-2-3 PASS ──
    if (action.type === "pass" && rules.passMode === "simultaneous") {
      if (d.pendingPass[seat] !== null) return err("ALREADY_THREW");
      const hand = d.hands[seat];
      if (!hand || !hand.includes(action.card)) return err("NO_SUCH_CARD");
      d.pendingPass[seat] = action.card;
      events.push({ type: "pass_picked", seat });

      if (d.pendingPass.every((c) => c !== null)) {
        const chosen = d.pendingPass as string[];
        for (let i = 0; i < d.players; i++) {
          const card = chosen[i] as string;
          const h = d.hands[i];
          const k = h?.indexOf(card) ?? -1;
          if (h && k >= 0) h.splice(k, 1);
        }
        for (let i = 0; i < d.players; i++) {
          const next = (i + d.direction + d.players) % d.players;
          d.hands[next]?.push(chosen[i] as string);
        }
        d.pendingPass = Array<string | null>(d.players).fill(null);
        d.roundPasses += d.players;
        d.phaseStartedAt = now;
        d.phaseEndsAt = now + rules.turnSeconds * 1000;
        events.push({ type: "all_passed", direction: d.direction });

        if (d.roundPasses >= d.players * 14) {
          finishRoundToReveal(
            d,
            {
              kind: "deadlock_reshuffle",
              callerSeat: seat,
              callerTeam: myTeam,
              targetSeat: null,
              targetTeam: null,
              shownHands: [],
              scoreDeltas: Array<number>(d.pairs).fill(0),
              headline: "DEADLOCK — FRESH DEAL",
              detail: "Nobody called Jackpot — reshuffling the deck.",
              nextHuddle: false,
            },
            rules,
            now,
            events,
          );
        }
      }
      return ok(d, events);
    }

    // ── CARD FLOW: CENTER 4 FACE-UP SWAP & FLUSH ──
    if (rules.passMode === "center_swap") {
      if (d.holder !== seat) return err("NOT_YOUR_TURN");
      if (action.type === "swap_center") {
        const hand = d.hands[seat];
        if (!hand) return err("ILLEGAL_MOVE");
        const hi = hand.indexOf(action.handCard);
        if (hi < 0) return err("NO_SUCH_CARD");
        const ci = action.centerIndex;
        const centerCard = d.center[ci];
        if (!centerCard) return err("ILLEGAL_MOVE");

        hand[hi] = centerCard;
        d.center[ci] = action.handCard;
        d.flushVotes = [];
        d.holder = (seat + d.direction + d.players) % d.players;
        d.roundPasses += 1;
        d.phaseStartedAt = now;
        d.phaseEndsAt = now + rules.turnSeconds * 1000;
        events.push({ type: "center_swapped", seat, centerIndex: ci });
      } else if (action.type === "vote_flush") {
        if (!d.flushVotes.includes(seat)) d.flushVotes.push(seat);
        if (d.flushVotes.length >= Math.ceil(d.players / 2)) {
          flushCenter(d, rng, events);
        } else {
          events.push({ type: "flush_voted", seat });
        }
        d.holder = (seat + d.direction + d.players) % d.players;
        d.roundPasses += 1;
        d.phaseStartedAt = now;
        d.phaseEndsAt = now + rules.turnSeconds * 1000;
      } else {
        return err("ILLEGAL_MOVE");
      }

      if (d.roundPasses >= d.players * 14) {
        finishRoundToReveal(
          d,
          {
            kind: "deadlock_reshuffle",
            callerSeat: seat,
            callerTeam: myTeam,
            targetSeat: null,
            targetTeam: null,
            shownHands: [],
            scoreDeltas: Array<number>(d.pairs).fill(0),
            headline: "DEADLOCK — FRESH DEAL",
            detail: "Nobody called Jackpot — reshuffling the deck.",
            nextHuddle: false,
          },
          rules,
          now,
          events,
        );
      }
      return ok(d, events);
    }

    return err("ILLEGAL_MOVE");
  },

  timeoutAction(s, seat, rules, rng) {
    if (s.phase === "huddle") return { type: "lock_huddle" };
    if (rules.passMode === "center_swap") return { type: "vote_flush" };
    const hand = s.hands[seat] ?? [];
    const blocked = rules.passMode === "relay" && rules.noPassBack ? s.lastReceived[seat] : null;
    const pool = blocked && hand.length > 1 ? hand.filter((c) => c !== blocked) : hand;
    const card = pool[rng.int(Math.max(1, pool.length))] ?? hand[0] ?? "";
    return { type: "pass", card };
  },

  autoAdvance(s) {
    if (s.phase === "reveal" && !s.places) {
      return { seat: 0, action: { type: "advance" }, afterMs: REVEAL_MS };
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

  botThinkMs(s, action) {
    if (s.phase === "huddle") return [700, 1400];
    if (action?.type === "call_jackpot") return [450, 950];
    if (action?.type === "call_suspect") return [500, 1100];
    if (action?.type === "signal") return [550, 1150];
    return [900, 1800];
  },

  botReply(s, seat, rules) {
    return jackpotBotReply(s, seat, rules);
  },

  view(s, viewer): JackpotView {
    const you = viewer === "spectator" ? null : viewer;
    const myTeam = you !== null ? teamOf(you, s.players) : null;
    const myPartner = you !== null ? partnerOf(you, s.players) : null;

    return {
      players: s.players,
      pairs: s.pairs,
      round: s.round,
      phase: s.phase,
      phaseStartedAt: s.phaseStartedAt,
      phaseEndsAt: s.phaseEndsAt,
      scores: s.scores,
      direction: s.direction,
      holder: s.holder,
      handCounts: s.hands.map((h) => h.length),
      myHand: you !== null ? [...(s.hands[you] ?? [])] : [],
      myBlockedCard: you !== null ? (s.lastReceived[you] ?? null) : null,
      passPicked: s.pendingPass.map((c) => c !== null),
      myPendingPass: you !== null ? (s.pendingPass[you] ?? null) : null,
      center: [...s.center],
      stockCount: s.stock.length,
      flushVotes: [...s.flushVotes],
      you,
      myTeam,
      myPartner,
      // STRICT HIDDEN INFO: ONLY send the viewer's own team sign plan (spectators get null)!
      myTeamSign: myTeam !== null && s.teamSigns[myTeam] ? { ...s.teamSigns[myTeam] } : null,
      huddleTeams: [...s.huddleTeams],
      huddleLockedTeams: s.teamSigns.map((ts, t) =>
        teamSeats(t, s.players).every((x) => ts.lockedSeats.includes(x)),
      ),
      recentTells: s.recentTells.slice(-10),
      signaledThisRound: [...s.signaledThisRound],
      suspectsUsed: [...s.suspectsUsed],
      mySuspectLockedUntil: myTeam !== null ? (s.suspectLockedUntil[myTeam] ?? null) : null,
      mySuspectRoundLocked: myTeam !== null ? !!s.suspectRoundLocked[myTeam] : false,
      reveal: s.reveal,
      stats: s.stats,
      places: s.places,
    };
  },

  isOver: (s) => s.places !== null,
  ranking: (s) => s.places ?? [],

  bots: {
    easy: (s, seat, rules, rng) => jackpotBotAction(s, seat, rules, "easy", rng),
    medium: (s, seat, rules, rng) => jackpotBotAction(s, seat, rules, "medium", rng),
    hard: (s, seat, rules, rng) => jackpotBotAction(s, seat, rules, "hard", rng),
  },
};

export { cardGroup, handProgress, hasFourOfAKind, isWildCard, parseCard } from "./deck";
export { jackpotChaos, jackpotKemps, jackpotNaija, jackpotQuick } from "./rules";
export { jackpotActionSchema, jackpotRulesSchema } from "./schemas";
export {
  allowedBuiltInSignals,
  isSignalAllowed,
  JACKPOT_LETTERS,
  JACKPOT_SIGNALS,
  PAIR_COLOURS,
  PAIR_NAMES,
  partnerOf,
  signalInfo,
  teamOf,
  teamSeats,
} from "./signals";
export { JACKPOT_BUILT_IN_SIGNALS } from "./types";
export type {
  JackpotAction,
  JackpotBuiltInSignalId,
  JackpotCorrectSuspect,
  JackpotDeckStyle,
  JackpotFalseJackpot,
  JackpotHuddleFreq,
  JackpotPassMode,
  JackpotPhase,
  JackpotPublicTell,
  JackpotReveal,
  JackpotRevealKind,
  JackpotRules,
  JackpotSignalCategory,
  JackpotSignalId,
  JackpotSignalPool,
  JackpotState,
  JackpotSuspectLimit,
  JackpotSuspectMode,
  JackpotTeamSign,
  JackpotView,
  JackpotWrongCooldown,
  JackpotWrongSuspect,
} from "./types";

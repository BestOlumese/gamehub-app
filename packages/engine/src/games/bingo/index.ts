import { err, ok } from "../../result";
import type { Ctx, GameDefinition, GameEvent, SeatIndex } from "../../types";
import {
  evaluateBoard,
  generateRandomBoard,
  isValidBoard,
  qualifiesForBingo,
  uncalledNumbers,
  type BoardEvaluation,
} from "./board";
import { bingoBot } from "./bots";
import {
  bingoChaos,
  bingoMarathon,
  bingoNaija,
  bingoQuick,
  effectiveTargetLines,
  hasFreeCenter,
  maxNumberFor,
  winsNeededFor,
} from "./rules";
import { bingoActionSchema, bingoRulesSchema } from "./schemas";
import type {
  BingoAction,
  BingoPublicPlayer,
  BingoRevealedPlayer,
  BingoRoundSummary,
  BingoRules,
  BingoState,
  BingoView,
  BingoWinReason,
} from "./types";

const SHOUT_WINDOW_MS = 5_000;
const REVEAL_MS = 5_500;

function cloneState(s: BingoState): BingoState {
  return {
    ...s,
    boards: s.boards.map((b) => [...b]),
    ready: [...s.ready],
    called: [...s.called],
    lastCall: s.lastCall
      ? { ...s.lastCall, doubleStrikeSeats: [...s.lastCall.doubleStrikeSeats] }
      : null,
    lineCounts: [...s.lineCounts],
    shoutCandidates: [...s.shoutCandidates],
    shoutOrder: [...s.shoutOrder],
    suddenDeathSeats: [...s.suddenDeathSeats],
    roundWins: [...s.roundWins],
    totalLines: [...s.totalLines],
    doubleStrikes: [...s.doubleStrikes],
    lastRound: s.lastRound,
    matchWinners: [...s.matchWinners],
  };
}

function nextStep(seat: SeatIndex, dir: 1 | -1, players: number): SeatIndex {
  return (seat + dir + players) % players;
}

function nextInSubset(
  from: SeatIndex,
  dir: 1 | -1,
  players: number,
  subset: readonly SeatIndex[],
): SeatIndex {
  const set = new Set(subset);
  for (let step = 1; step <= players; step++) {
    const candidate = (from + dir * step + players * 2) % players;
    if (set.has(candidate)) return candidate;
  }
  return subset[0] ?? 0;
}

function startRound(
  players: number,
  round: number,
  starter: SeatIndex,
  roundWins: number[],
  totalLines: number[],
  doubleStrikes: number[],
  ctx: Ctx<BingoRules>,
): BingoState {
  const { rules, rng, now } = ctx;
  const boards = Array.from({ length: players }, () =>
    generateRandomBoard(rules.gridSize, rules.freeCenter, rng),
  );
  const instant = rules.prepMode === "instant";
  const ready = Array.from({ length: players }, () => instant);
  const phase = instant ? "play" : "prep";
  const phaseEndsAt = instant
    ? rules.callMode === "players"
      ? now + rules.turnSeconds * 1000
      : now + rules.callerSeconds * 1000
    : now + rules.prepSeconds * 1000;

  return {
    players,
    phase,
    round,
    targetLines: rules.targetLines,
    visibility: rules.visibility,
    callMode: rules.callMode,
    starter,
    turn: starter,
    direction: 1,
    boards,
    ready,
    called: [],
    lastCall: null,
    lineCounts: Array.from({ length: players }, () => 0),
    shoutCandidates: [],
    shoutOrder: [],
    shoutTriggerSeat: null,
    suddenDeathSeats: [],
    phaseEndsAt,
    roundWins,
    totalLines,
    doubleStrikes,
    lastRound: null,
    matchWinners: [],
  };
}

function buildRevealedSheets(
  s: BingoState,
  evals: readonly BoardEvaluation[],
  winners: readonly SeatIndex[],
): BingoRevealedPlayer[] {
  const winnerSet = new Set(winners);
  return s.boards.map((board, seat) => {
    const ev = evals[seat] ?? {
      completedLines: [],
      hasDiagonal: false,
      markedCount: 0,
      isFullHouse: false,
      closestMissing: 0,
      oneAwayNumbers: [],
    };
    return {
      seat,
      board: [...board],
      completedLines: ev.completedLines,
      markedCount: ev.markedCount,
      closestMissing: winnerSet.has(seat) ? 0 : ev.closestMissing,
      oneAwayNumbers: ev.oneAwayNumbers,
      winner: winnerSet.has(seat),
    };
  });
}

function concludeRound(
  d: BingoState,
  winners: SeatIndex[],
  reason: BingoWinReason,
  evals: readonly BoardEvaluation[],
  rules: BingoRules,
  now: number,
  events: GameEvent[],
) {
  for (let i = 0; i < d.players; i++) {
    const ev = evals[i];
    if (ev) d.totalLines[i] = (d.totalLines[i] ?? 0) + ev.completedLines.length;
  }
  for (const w of winners) {
    d.roundWins[w] = (d.roundWins[w] ?? 0) + 1;
  }

  const summary: BingoRoundSummary = {
    round: d.round,
    winners: [...winners],
    reason,
    winningNumber: d.lastCall?.number ?? null,
    calledBy: d.lastCall?.by ?? null,
    callsCount: d.called.length,
    called: [...d.called],
    sheets: buildRevealedSheets(d, evals, winners),
  };

  d.lastRound = summary;
  d.shoutCandidates = [];
  d.shoutOrder = [];
  d.shoutTriggerSeat = null;
  d.suddenDeathSeats = [];

  const targetWins = winsNeededFor(rules.matchMode);
  const topWins = Math.max(...d.roundWins);
  const champions = d.roundWins
    .map((w, seat) => ({ w, seat }))
    .filter((x) => x.w >= targetWins && x.w === topWins)
    .map((x) => x.seat);

  events.push({
    type: "round_won",
    round: d.round,
    winners: [...winners],
    reason,
    winningNumber: summary.winningNumber,
  });

  if (champions.length > 0) {
    d.phase = "ended";
    d.matchWinners = champions;
    d.phaseEndsAt = null;
    events.push({ type: "match_ended", winners: champions });
  } else {
    d.phase = "round_reveal";
    d.phaseEndsAt = now + REVEAL_MS;
  }
}

function resolveQualification(
  d: BingoState,
  candidates: SeatIndex[],
  evals: readonly BoardEvaluation[],
  callerSeat: SeatIndex | null,
  shoutOrder: readonly SeatIndex[],
  rules: BingoRules,
  now: number,
  events: GameEvent[],
) {
  if (candidates.length === 1) {
    concludeRound(d, candidates, "solo", evals, rules, now, events);
    return;
  }

  // Reflex shout race: first candidate to shout takes the win.
  if (
    (rules.tieBreaker === "shout_race" || rules.shoutMode === "reflex") &&
    shoutOrder.length > 0
  ) {
    const firstShouter = shoutOrder[0];
    if (firstShouter !== undefined && candidates.includes(firstShouter)) {
      concludeRound(d, [firstShouter], "shout_race", evals, rules, now, events);
      return;
    }
  }

  // Step 1: Most completed lines wins (e.g. double-strike 6 beats 5).
  let maxLines = -1;
  for (const seat of candidates) {
    const count = evals[seat]?.completedLines.length ?? 0;
    if (count > maxLines) maxLines = count;
  }
  const topByLines = candidates.filter(
    (seat) => (evals[seat]?.completedLines.length ?? 0) === maxLines,
  );
  if (topByLines.length === 1) {
    concludeRound(d, topByLines, "lines", evals, rules, now, events);
    return;
  }

  // Step 2: Caller advantage ("Na my number!") in lines_caller_sudden_death.
  if (
    rules.tieBreaker === "lines_caller_sudden_death" &&
    callerSeat !== null &&
    topByLines.includes(callerSeat)
  ) {
    concludeRound(d, [callerSeat], "caller", evals, rules, now, events);
    return;
  }

  // Step 3: Shared win OR Sudden Death.
  const remaining = uncalledNumbers(d.called, rules.gridSize, rules.freeCenter);
  if (rules.tieBreaker === "lines_shared" || remaining.length === 0) {
    concludeRound(d, topByLines, "shared", evals, rules, now, events);
    return;
  }

  // Enter Sudden Death among tied top contenders!
  d.phase = "play";
  d.suddenDeathSeats = [...topByLines];
  d.shoutCandidates = [];
  d.shoutOrder = [];
  d.shoutTriggerSeat = null;
  if (rules.callMode === "players") {
    const anchor = callerSeat ?? d.turn;
    d.turn = nextInSubset(anchor, d.direction, d.players, d.suddenDeathSeats);
    d.phaseEndsAt = now + rules.turnSeconds * 1000;
  } else {
    d.phaseEndsAt = now + rules.callerSeconds * 1000;
  }
  events.push({ type: "sudden_death", seats: [...topByLines], maxLines });
}

function applyCalledNumber(
  d: BingoState,
  num: number,
  callerSeat: SeatIndex | null,
  rules: BingoRules,
  now: number,
  events: GameEvent[],
) {
  d.called.push(num);
  const calledSet = new Set(d.called);
  const evals = d.boards.map((b) => evaluateBoard(b, calledSet, rules.gridSize));

  const doubleStrikeSeats: SeatIndex[] = [];
  let callerDelta = 0;
  for (let i = 0; i < d.players; i++) {
    const prev = d.lineCounts[i] ?? 0;
    const next = evals[i]?.completedLines.length ?? 0;
    const delta = next - prev;
    d.lineCounts[i] = next;
    if (delta >= 2) {
      doubleStrikeSeats.push(i);
      d.doubleStrikes[i] = (d.doubleStrikes[i] ?? 0) + 1;
    }
    if (i === callerSeat) callerDelta = delta;
  }

  d.lastCall = {
    number: num,
    by: callerSeat,
    seq: d.called.length,
    doubleStrikeSeats,
  };

  events.push({
    type: "called",
    number: num,
    by: callerSeat,
    seq: d.called.length,
    doubleStrikeCount: doubleStrikeSeats.length,
  });

  if (doubleStrikeSeats.length > 0 && rules.visibility !== "blind") {
    events.push({ type: "double_strike", seats: doubleStrikeSeats });
  }

  // Case A: Sudden Death in progress — first contender to pull strictly ahead wins immediately.
  if (d.suddenDeathSeats.length > 0) {
    let best = -1;
    for (const seat of d.suddenDeathSeats) {
      const count = evals[seat]?.completedLines.length ?? 0;
      if (count > best) best = count;
    }
    const leaders = d.suddenDeathSeats.filter(
      (seat) => (evals[seat]?.completedLines.length ?? 0) === best,
    );
    const remaining = uncalledNumbers(d.called, rules.gridSize, rules.freeCenter);
    if (leaders.length === 1) {
      concludeRound(d, leaders, "sudden_death", evals, rules, now, events);
      return;
    }
    if (remaining.length === 0) {
      concludeRound(d, leaders, "shared", evals, rules, now, events);
      return;
    }
    // Narrow to leaders if some fell behind, then continue sudden death.
    d.suddenDeathSeats = leaders;
    if (rules.callMode === "players") {
      d.turn = nextInSubset(callerSeat ?? d.turn, d.direction, d.players, d.suddenDeathSeats);
      d.phaseEndsAt = now + rules.turnSeconds * 1000;
    } else {
      d.phaseEndsAt = now + rules.callerSeconds * 1000;
    }
    return;
  }

  // Case B: Normal play — check who qualifies for Bingo!
  const qualifiers: SeatIndex[] = [];
  for (let i = 0; i < d.players; i++) {
    const ev = evals[i];
    if (ev && qualifiesForBingo(ev, rules)) qualifiers.push(i);
  }

  if (qualifiers.length > 0) {
    if (rules.shoutMode === "auto") {
      resolveQualification(d, qualifiers, evals, callerSeat, [], rules, now, events);
      return;
    }
    d.phase = "shout";
    d.shoutCandidates = qualifiers;
    d.shoutOrder = [];
    d.shoutTriggerSeat = callerSeat;
    d.phaseEndsAt = now + SHOUT_WINDOW_MS;
    // Never reveal WHICH seats qualified in blind mode!
    events.push({ type: "bingo_ready", count: qualifiers.length });
    return;
  }

  // Guard against empty uncalled pool (theoretical safety net).
  const remaining = uncalledNumbers(d.called, rules.gridSize, rules.freeCenter);
  if (remaining.length === 0) {
    let best = -1;
    for (let i = 0; i < d.players; i++) {
      const c = evals[i]?.completedLines.length ?? 0;
      if (c > best) best = c;
    }
    const leaders = Array.from({ length: d.players }, (_, i) => i).filter(
      (i) => (evals[i]?.completedLines.length ?? 0) === best,
    );
    concludeRound(d, leaders, leaders.length === 1 ? "lines" : "shared", evals, rules, now, events);
    return;
  }

  // Continue playing: optional Reverse on Double & Double-Strike Bonus Turn.
  if (rules.callMode === "players" && callerSeat !== null) {
    if (rules.reverseOnDouble && callerDelta >= 2 && d.players > 2) {
      d.direction = d.direction === 1 ? -1 : 1;
      events.push({ type: "direction_reversed", direction: d.direction });
    }
    if (rules.doubleStrikeBonus && callerDelta >= 2) {
      d.turn = callerSeat;
      events.push({ type: "bonus_turn", seat: callerSeat, linesGained: callerDelta });
    } else {
      d.turn = nextStep(callerSeat, d.direction, d.players);
    }
    d.phaseEndsAt = now + rules.turnSeconds * 1000;
  } else {
    d.phaseEndsAt = now + rules.callerSeconds * 1000;
  }
}

export const bingo: GameDefinition<BingoState, BingoAction, BingoView, BingoRules> = {
  slug: "bingo",
  minPlayers: 2,
  maxPlayers: 8,
  presets: {
    naija: bingoNaija,
    quick: bingoQuick,
    chaos: bingoChaos,
    marathon: bingoMarathon,
  },
  ruleSchema: bingoRulesSchema,
  actionSchema: bingoActionSchema,

  setup(players, ctx, first = 0) {
    const starter = ((first % players) + players) % players;
    return startRound(
      players,
      1,
      starter,
      Array.from({ length: players }, () => 0),
      Array.from({ length: players }, () => 0),
      Array.from({ length: players }, () => 0),
      ctx,
    );
  },

  currentSeats(s) {
    if (s.phase === "prep") {
      const waiting: SeatIndex[] = [];
      for (let i = 0; i < s.players; i++) {
        if (!s.ready[i]) waiting.push(i);
      }
      return waiting;
    }
    if (s.phase === "play") {
      return s.callMode === "players" ? [s.turn] : [];
    }
    if (s.phase === "shout") {
      return s.shoutCandidates.filter((seat) => !s.shoutOrder.includes(seat));
    }
    return [];
  },

  legalActions(s, seat, rules) {
    if (seat < 0 || seat >= s.players) return [];
    if (s.phase === "prep") {
      return s.ready[seat] ? [] : [{ type: "submit_board" }];
    }
    if (s.phase === "play") {
      if (rules.callMode !== "players" || s.turn !== seat) return [];
      return uncalledNumbers(s.called, rules.gridSize, rules.freeCenter).map((number) => ({
        type: "call" as const,
        number,
      }));
    }
    if (s.phase === "shout") {
      return s.shoutCandidates.includes(seat) && !s.shoutOrder.includes(seat)
        ? [{ type: "shout_bingo" }]
        : [];
    }
    return [];
  },

  apply(s, { seat, action }, ctx) {
    const { rules, now, rng } = ctx;
    if (s.phase === "ended") return err("GAME_OVER");
    const d = cloneState(s);
    const events: GameEvent[] = [];

    switch (action.type) {
      case "submit_board": {
        if (s.phase !== "prep") return err("NOT_ALLOWED");
        if (seat < 0 || seat >= s.players || s.ready[seat]) return err("NOT_YOUR_TURN");
        if (action.board !== undefined) {
          if (!isValidBoard(action.board, rules.gridSize, rules.freeCenter)) {
            return err("BAD_ACTION");
          }
          d.boards[seat] = [...action.board];
        }
        d.ready[seat] = true;
        events.push({ type: "sheet_ready", seat });

        if (d.ready.every(Boolean)) {
          d.phase = "play";
          d.phaseEndsAt =
            rules.callMode === "players"
              ? now + rules.turnSeconds * 1000
              : now + rules.callerSeconds * 1000;
          events.push({ type: "prep_done" });
        }
        return ok(d, events);
      }

      case "call": {
        if (s.phase !== "play") return err("NOT_ALLOWED");
        if (rules.callMode !== "players") return err("NOT_ALLOWED");
        if (seat !== s.turn) return err("NOT_YOUR_TURN");
        const maxNum = maxNumberFor(rules.gridSize, rules.freeCenter);
        if (!Number.isInteger(action.number) || action.number < 1 || action.number > maxNum) {
          return err("ILLEGAL_MOVE");
        }
        if (s.called.includes(action.number)) return err("ILLEGAL_MOVE");

        applyCalledNumber(d, action.number, seat, rules, now, events);
        return ok(d, events);
      }

      case "auto_call": {
        if (s.phase !== "play" || rules.callMode !== "random_caller") return err("NOT_ALLOWED");
        const remaining = uncalledNumbers(s.called, rules.gridSize, rules.freeCenter);
        if (remaining.length === 0) return err("ILLEGAL_MOVE");
        const pick = remaining[rng.int(remaining.length)] ?? remaining[0];
        if (pick === undefined) return err("ILLEGAL_MOVE");
        applyCalledNumber(d, pick, null, rules, now, events);
        return ok(d, events);
      }

      case "shout_bingo": {
        if (s.phase !== "shout") return err("NOT_ALLOWED");
        if (!s.shoutCandidates.includes(seat) || s.shoutOrder.includes(seat)) {
          return err("NOT_YOUR_TURN");
        }
        d.shoutOrder.push(seat);
        events.push({ type: "shouted", seat });

        const calledSet = new Set(d.called);
        const evals = d.boards.map((b) => evaluateBoard(b, calledSet, rules.gridSize));

        // Reflex / Shout Race resolves immediately on the very first shout!
        if (rules.shoutMode === "reflex" || rules.tieBreaker === "shout_race") {
          resolveQualification(
            d,
            d.shoutCandidates,
            evals,
            d.shoutTriggerSeat,
            d.shoutOrder,
            rules,
            now,
            events,
          );
          return ok(d, events);
        }

        // Standard button mode: resolve once all eligible players have shouted.
        if (d.shoutOrder.length >= d.shoutCandidates.length) {
          resolveQualification(
            d,
            d.shoutCandidates,
            evals,
            d.shoutTriggerSeat,
            d.shoutOrder,
            rules,
            now,
            events,
          );
        }
        return ok(d, events);
      }

      case "advance": {
        if (s.phase !== "round_reveal") return err("NOT_ALLOWED");
        const nextStarter = (s.starter + 1) % s.players;
        const next = startRound(
          s.players,
          s.round + 1,
          nextStarter,
          [...s.roundWins],
          [...s.totalLines],
          [...s.doubleStrikes],
          ctx,
        );
        events.push({ type: "next_round", round: next.round });
        return ok(next, events);
      }

      default:
        return err("BAD_ACTION");
    }
  },

  timeoutAction(s, seat, rules, rng) {
    if (s.phase === "prep") return { type: "submit_board" };
    if (s.phase === "shout") return { type: "shout_bingo" };
    const uncalled = uncalledNumbers(s.called, rules.gridSize, rules.freeCenter);
    const pick = uncalled[rng.int(uncalled.length)] ?? uncalled[0] ?? 1;
    // Only players mode reaches timeoutAction in play; keep valid fallback for safety.
    void seat;
    return { type: "call", number: pick };
  },

  autoAdvance(s, rules) {
    if (s.phase === "play" && rules.callMode === "random_caller") {
      return { seat: 0, action: { type: "auto_call" }, afterMs: rules.callerSeconds * 1000 };
    }
    if (s.phase === "round_reveal") {
      return { seat: 0, action: { type: "advance" }, afterMs: REVEAL_MS };
    }
    return null;
  },

  turnDeadline(s, seat, rules) {
    if (s.phase === "play" && rules.callMode === "random_caller") return null;
    if (!this.currentSeats(s).includes(seat)) return null;
    return s.phaseEndsAt;
  },

  timeoutCounts(s) {
    return s.phase === "play";
  },

  eventPauses: {
    called: 400,
    double_strike: 650,
    sudden_death: 1_200,
    shouted: 600,
  },

  botThinkMs(s) {
    if (s.phase === "prep") return [250, 600];
    if (s.phase === "shout") return [220, 480];
    return [500, 1_100];
  },

  view(s, viewer) {
    // Derive grid size cleanly from board length (pure, zero extra state).
    const firstBoardLen = s.boards[0]?.length ?? 25;
    const gridSize = Math.round(Math.sqrt(firstBoardLen)) as 4 | 5 | 6 | 7;
    const useCenter = hasFreeCenter(
      gridSize,
      (s.boards[0]?.[Math.floor(firstBoardLen / 2)] ?? 1) === 0,
    );
    const maxNumber = maxNumberFor(gridSize, useCenter);
    const calledSet = new Set(s.called);

    // Note: view() doesn't receive `rules`, so we compute visibility / target from state safely
    // OR better: store `rules` snapshot in `BingoState`? Wait — let's check below!
    const myBoard =
      viewer !== "spectator" && s.boards[viewer] ? [...(s.boards[viewer] ?? [])] : null;
    const myEval = myBoard ? evaluateBoard(myBoard, calledSet, gridSize) : null;

    // Wait: let's make sure `view()` knows `visibility` and `targetLines` from `s`!
    // We'll store lightweight `rulesMeta` on `BingoState` right below.
    const hideProgress =
      s.visibility === "blind" && (s.phase === "prep" || s.phase === "play" || s.phase === "shout");

    const players: BingoPublicPlayer[] = Array.from({ length: s.players }, (_, seat) => {
      const board = s.boards[seat] ?? [];
      const ev = hideProgress ? null : evaluateBoard(board, calledSet, gridSize);
      return {
        seat,
        ready: s.ready[seat] ?? false,
        lineCount: ev ? ev.completedLines.length : null,
        markedCount: ev ? ev.markedCount : null,
        roundWins: s.roundWins[seat] ?? 0,
        totalLines: s.totalLines[seat] ?? 0,
        doubleStrikes: s.doubleStrikes[seat] ?? 0,
        shouted: s.shoutOrder.includes(seat),
        inSuddenDeath: s.suddenDeathSeats.includes(seat),
      };
    });

    const isRevealed = s.phase === "round_reveal" || s.phase === "ended";

    return {
      phase: s.phase,
      round: s.round,
      gridSize,
      maxNumber,
      freeCenter: useCenter,
      targetLines: s.targetLines,
      effectiveTarget: effectiveTargetLines(gridSize, s.targetLines),
      turn: s.phase === "play" && s.callMode === "players" ? s.turn : null,
      direction: s.direction,
      called: [...s.called],
      lastCall: s.lastCall
        ? {
            ...s.lastCall,
            // In blind mode, don't leak WHICH opponent double-struck during active play.
            doubleStrikeSeats: hideProgress
              ? s.lastCall.doubleStrikeSeats.filter((seat) => seat === viewer)
              : [...s.lastCall.doubleStrikeSeats],
          }
        : null,
      phaseEndsAt: s.phaseEndsAt,
      suddenDeathSeats: [...s.suddenDeathSeats],
      myBoard,
      myLines: myEval ? myEval.completedLines : [],
      myMarkedCount: myEval ? myEval.markedCount : 0,
      myOneAway: myEval ? myEval.oneAwayNumbers : [],
      canShout:
        s.phase === "shout" &&
        viewer !== "spectator" &&
        s.shoutCandidates.includes(viewer) &&
        !s.shoutOrder.includes(viewer),
      hasShouted: s.phase === "shout" && viewer !== "spectator" && s.shoutOrder.includes(viewer),
      shoutPendingCount:
        s.phase === "shout" ? Math.max(0, s.shoutCandidates.length - s.shoutOrder.length) : 0,
      players,
      lastRound: isRevealed ? s.lastRound : null,
      matchWinners: [...s.matchWinners],
    };
  },

  isOver(s) {
    return s.phase === "ended";
  },

  ranking(s) {
    const calledSet = new Set(s.called);
    const firstLen = s.boards[0]?.length ?? 25;
    const gridSize = Math.round(Math.sqrt(firstLen)) as 4 | 5 | 6 | 7;
    const finalLines = s.boards.map(
      (b) => evaluateBoard(b, calledSet, gridSize).completedLines.length,
    );
    const winnerSet = new Set(s.matchWinners);

    const rows = Array.from({ length: s.players }, (_, seat) => ({
      seat,
      champ: winnerSet.has(seat) ? 1 : 0,
      wins: s.roundWins[seat] ?? 0,
      finalL: finalLines[seat] ?? 0,
      totalL: s.totalLines[seat] ?? 0,
    }));

    rows.sort(
      (a, b) =>
        b.champ - a.champ ||
        b.wins - a.wins ||
        b.finalL - a.finalL ||
        b.totalL - a.totalL ||
        a.seat - b.seat,
    );

    const groups: SeatIndex[][] = [];
    for (const r of rows) {
      const prev = groups.at(-1);
      const prevRow = prev ? rows.find((x) => x.seat === prev[0]) : null;
      if (
        prev &&
        prevRow &&
        prevRow.champ === r.champ &&
        prevRow.wins === r.wins &&
        prevRow.finalL === r.finalL &&
        prevRow.totalL === r.totalL
      ) {
        prev.push(r.seat);
      } else {
        groups.push([r.seat]);
      }
    }
    return groups;
  },

  bots: {
    easy: bingoBot("easy"),
    medium: bingoBot("medium"),
    hard: bingoBot("hard"),
  },
};

export {
  BINGO_BANTER,
  bingoBanterText,
  bingoChaos,
  bingoMarathon,
  bingoNaija,
  bingoQuick,
} from "./rules";
export { bingoActionSchema, bingoRulesSchema } from "./schemas";
export { BINGO_BANTER_IDS } from "./types";
export type {
  BingoAction,
  BingoBanterId,
  BingoCallMode,
  BingoGridSize,
  BingoLastCall,
  BingoLine,
  BingoMatchMode,
  BingoPhase,
  BingoPrepMode,
  BingoPublicPlayer,
  BingoRevealedPlayer,
  BingoRoundSummary,
  BingoRules,
  BingoShoutMode,
  BingoState,
  BingoTargetLines,
  BingoTieBreaker,
  BingoView,
  BingoVisibility,
  BingoWinReason,
} from "./types";

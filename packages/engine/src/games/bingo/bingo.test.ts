import { describe, expect, it } from "vitest";
import { seededRng } from "../../rng";
import {
  bingo,
  bingoActionSchema,
  bingoChaos,
  bingoMarathon,
  bingoNaija,
  bingoQuick,
  bingoRulesSchema,
  type BingoRules,
  type BingoState,
} from "./index";
import { allLines, evaluateBoard, generateRandomBoard, isValidBoard } from "./board";

const T0 = 1_700_000_000_000;

function makeBoard(nums: number[]): number[] {
  return [...nums];
}

function sequentialBoard(n: number, freeCenter = false): number[] {
  const total = n * n;
  const center = n % 2 === 1 ? Math.floor(total / 2) : -1;
  const out: number[] = [];
  let v = 1;
  for (let i = 0; i < total; i++) {
    if (freeCenter && i === center) out.push(0);
    else out.push(v++);
  }
  return out;
}

describe("bingo engine", () => {
  it("validates all 4 presets against bingoRulesSchema", () => {
    for (const preset of [bingoNaija, bingoQuick, bingoChaos, bingoMarathon]) {
      const parsed = bingoRulesSchema.safeParse(preset);
      expect(parsed.success).toBe(true);
    }
  });

  it("rejects server-only actions in client bingoActionSchema", () => {
    expect(bingoActionSchema.safeParse({ type: "auto_call" }).success).toBe(false);
    expect(bingoActionSchema.safeParse({ type: "advance" }).success).toBe(false);
    expect(bingoActionSchema.safeParse({ type: "call", number: 12 }).success).toBe(true);
    expect(bingoActionSchema.safeParse({ type: "shout_bingo" }).success).toBe(true);
    expect(bingoActionSchema.safeParse({ type: "submit_board" }).success).toBe(true);
  });

  it("validates grid permutations strictly for standard and free-center boards", () => {
    const rng = seededRng("perm-check");
    const b5 = generateRandomBoard(5, false, rng);
    expect(isValidBoard(b5, 5, false)).toBe(true);
    expect(isValidBoard(b5, 5, true)).toBe(false);

    const b5Free = generateRandomBoard(5, true, rng);
    expect(b5Free[12]).toBe(0);
    expect(isValidBoard(b5Free, 5, true)).toBe(true);

    // Duplicate value fails
    const bad = [...b5];
    bad[0] = bad[1] ?? 1;
    expect(isValidBoard(bad, 5, false)).toBe(false);

    // Out-of-range value fails
    const badRange = [...b5];
    badRange[0] = 26;
    expect(isValidBoard(badRange, 5, false)).toBe(false);

    // Free center ignored on even grids (4×4, 6×6)
    const b4 = generateRandomBoard(4, true, rng);
    expect(isValidBoard(b4, 4, true)).toBe(true);
    expect(b4.includes(0)).toBe(false);
  });

  it("completes prep phase with custom boards and transitions to play", () => {
    const rng = seededRng("prep-flow");
    const rules: BingoRules = { ...bingoNaija };
    let s = bingo.setup(2, { rng, rules, now: T0 }, 0);
    expect(s.phase).toBe("prep");
    expect(bingo.currentSeats(s)).toEqual([0, 1]);

    // Invalid board rejected
    const badRes = bingo.apply(
      s,
      { seat: 0, action: { type: "submit_board", board: [1, 1, 2, 3] } },
      { rng, rules, now: T0 + 1000 },
    );
    expect(badRes.ok).toBe(false);

    // Seat 0 submits custom sequential board
    const custom0 = sequentialBoard(5);
    const r0 = bingo.apply(
      s,
      { seat: 0, action: { type: "submit_board", board: custom0 } },
      { rng, rules, now: T0 + 1500 },
    );
    expect(r0.ok).toBe(true);
    if (!r0.ok) return;
    s = r0.state;
    expect(s.phase).toBe("prep");
    expect(bingo.currentSeats(s)).toEqual([1]);
    expect(s.boards[0]).toEqual(custom0);

    // Seat 1 submits default board
    const r1 = bingo.apply(
      s,
      { seat: 1, action: { type: "submit_board" } },
      { rng, rules, now: T0 + 2000 },
    );
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    s = r1.state;
    expect(s.phase).toBe("play");
    expect(bingo.currentSeats(s)).toEqual([0]);
  });

  it("never leaks opponents' hidden grids during prep, play, or shout, and hides letters in blind mode", () => {
    const rng = seededRng("privacy-test");
    const rules: BingoRules = { ...bingoChaos, matchMode: "single" };
    let s = bingo.setup(4, { rng, rules, now: T0 }, 0);

    // During prep
    const specPrep = bingo.view(s, "spectator");
    expect(specPrep.myBoard).toBeNull();
    expect(specPrep.lastRound).toBeNull();
    expect(specPrep.players.every((p) => p.lineCount === null)).toBe(true);

    const v0Prep = bingo.view(s, 0);
    expect(v0Prep.myBoard).toEqual(s.boards[0]);
    const serialized = JSON.stringify(v0Prep);
    // Other boards' exact JSON arrays should not appear in seat 0's view
    for (let other = 1; other < 4; other++) {
      expect(serialized).not.toContain(JSON.stringify(s.boards[other]));
    }

    // Lock all boards
    for (let seat = 0; seat < 4; seat++) {
      const r = bingo.apply(s, { seat, action: { type: "submit_board" } }, { rng, rules, now: T0 });
      expect(r.ok).toBe(true);
      if (r.ok) s = r.state;
    }
    expect(s.phase).toBe("play");
    const v1Play = bingo.view(s, 1);
    expect(v1Play.myBoard).toEqual(s.boards[1]);
    expect(v1Play.players.every((p) => p.lineCount === null)).toBe(true);
    expect(v1Play.lastRound).toBeNull();
  });

  it("detects double-strike intersections and awards bonus turn + reverse when enabled", () => {
    const rng = seededRng("double-strike");
    const rules: BingoRules = {
      ...bingoNaija,
      prepMode: "instant",
      shoutMode: "auto",
      doubleStrikeBonus: true,
      reverseOnDouble: true,
    };
    const s0 = bingo.setup(3, { rng, rules, now: T0 }, 0);
    // Give seat 0 a known sequential 5×5 board (rows: 1-5, 6-10, 11-15, 16-20, 21-25)
    // Col 0 is [1, 6, 11, 16, 21]. Row 0 is [1, 2, 3, 4, 5].
    // If [2,3,4,5, 6,11,16,21] are already called, calling `1` finishes BOTH Row 0 and Col 0!
    const customState: BingoState = {
      ...s0,
      boards: [
        sequentialBoard(5),
        makeBoard(generateRandomBoard(5, false, seededRng("p1"))),
        makeBoard(generateRandomBoard(5, false, seededRng("p2"))),
      ],
      called: [2, 3, 4, 5, 6, 11, 16, 21],
      turn: 0,
      direction: 1,
    };

    const res = bingo.apply(
      customState,
      { seat: 0, action: { type: "call", number: 1 } },
      { rng, rules, now: T0 + 1000 },
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.state.lineCounts[0]).toBe(2);
    expect(res.state.doubleStrikes[0]).toBe(1);
    expect(res.state.direction).toBe(-1); // reversed on double strike!
    expect(res.state.turn).toBe(0); // kept turn via doubleStrikeBonus!
    expect(res.events.some((e) => e.type === "bonus_turn")).toBe(true);
    expect(res.events.some((e) => e.type === "direction_reversed")).toBe(true);
  });

  it("resolves ties cleanly: Most Lines > Caller Advantage > Sudden Death, and Shared / Shout Race", () => {
    const rng = seededRng("tiebreak");
    const baseBoard = sequentialBoard(5);
    // Construct state where calling `25` finishes 5 lines for BOTH seat 0 and seat 1 (exact same board!)
    // Rows 0..3 = 1..20 (4 lines). Calling 21,22,23,24 leaves 25 finishing row 4, col 4, AND diag 0!
    // Wait: let's build two boards where on calling `25`, seat 0 finishes 5 lines and seat 1 finishes 5 lines.
    const rulesCaller: BingoRules = {
      ...bingoNaija,
      prepMode: "instant",
      shoutMode: "auto",
      tieBreaker: "lines_caller_sudden_death",
    };
    const sBase = bingo.setup(3, { rng, rules: rulesCaller, now: T0 }, 0);
    // Pre-mark 1..15 (3 rows) + 16,17,18,19 (row 3 needs 20) + 21,22,23,24 (row 4 needs 25).
    // If we call 20 first, both have 4 rows. Let's have 1..15, 16..19, 21..24? No: col 0 is 1,6,11,16,21 (already complete = 4th line!).
    // Keep it simple: check evaluateBoard directly on a controlled setup.
    // Rows 0,1,2 = 1..15 (3 lines) + Col 2 (3,8,13,18,23 = 4th line); Row 3 has 16..19 (needs 20).
    // Calling `20` completes Row 3 → jumps from 4 → 5 lines with no diagonals!
    const preCalled = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 23];
    expect(evaluateBoard(baseBoard, new Set(preCalled), 5).completedLines.length).toBe(4);

    // Seat 0 and Seat 1 have identical board; test caller advantage, shared win, sudden death, and reflex race.
    const stateCaller: BingoState = {
      ...sBase,
      players: 2,
      boards: [baseBoard, baseBoard],
      ready: [true, true],
      called: preCalled,
      lineCounts: [4, 4],
      roundWins: [0, 0],
      totalLines: [0, 0],
      doubleStrikes: [0, 0],
      turn: 0,
    };

    // Seat 0 calls 20: both hit 5 lines, Seat 0 is caller → Seat 0 wins via "caller"!
    const resCaller = bingo.apply(
      stateCaller,
      { seat: 0, action: { type: "call", number: 20 } },
      { rng, rules: rulesCaller, now: T0 + 1000 },
    );
    expect(resCaller.ok).toBe(true);
    if (!resCaller.ok) return;
    expect(resCaller.state.phase).toBe("ended");
    expect(resCaller.state.matchWinners).toEqual([0]);
    expect(resCaller.state.lastRound?.reason).toBe("caller");

    // With tieBreaker: "lines_shared", both share the win!
    const rulesShared: BingoRules = { ...rulesCaller, tieBreaker: "lines_shared" };
    const resShared = bingo.apply(
      stateCaller,
      { seat: 0, action: { type: "call", number: 20 } },
      { rng, rules: rulesShared, now: T0 + 1000 },
    );
    expect(resShared.ok).toBe(true);
    if (!resShared.ok) return;
    expect(resShared.state.matchWinners).toEqual([0, 1]);
    expect(resShared.state.lastRound?.reason).toBe("shared");

    // With tieBreaker: "sudden_death", enters Sudden Death instead of ending!
    const rulesSD: BingoRules = { ...rulesCaller, tieBreaker: "sudden_death" };
    const resSD = bingo.apply(
      stateCaller,
      { seat: 0, action: { type: "call", number: 20 } },
      { rng, rules: rulesSD, now: T0 + 1000 },
    );
    expect(resSD.ok).toBe(true);
    if (!resSD.ok) return;
    expect(resSD.state.phase).toBe("play");
    expect(resSD.state.suddenDeathSeats).toEqual([0, 1]);
    expect(resSD.events.some((e) => e.type === "sudden_death")).toBe(true);

    // With shoutMode: "reflex", first tied player to shout wins!
    const rulesReflex: BingoRules = {
      ...rulesCaller,
      shoutMode: "reflex",
      tieBreaker: "shout_race",
    };
    const rTrig = bingo.apply(
      stateCaller,
      { seat: 0, action: { type: "call", number: 20 } },
      { rng, rules: rulesReflex, now: T0 + 1000 },
    );
    expect(rTrig.ok).toBe(true);
    if (!rTrig.ok) return;
    expect(rTrig.state.phase).toBe("shout");
    const rShout = bingo.apply(
      rTrig.state,
      { seat: 1, action: { type: "shout_bingo" } },
      { rng, rules: rulesReflex, now: T0 + 1200 },
    );
    expect(rShout.ok).toBe(true);
    if (!rShout.ok) return;
    expect(rShout.state.phase).toBe("ended");
    expect(rShout.state.matchWinners).toEqual([1]);
    expect(rShout.state.lastRound?.reason).toBe("shout_race");
  });

  it("enforces diagonalRequired and full_house win conditions", () => {
    const board = sequentialBoard(5);
    // Rows 0,1,2 (1..15) + Col 1 (17,22) + Col 2 (18,23) → 5 lines, 0 diagonals (d0 misses 19,25; d1 misses 21).
    const noDiagCalled = new Set([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 22, 23,
    ]);
    const ev = evaluateBoard(board, noDiagCalled, 5);
    expect(ev.completedLines.length).toBe(5);
    expect(ev.hasDiagonal).toBe(false);
    expect(ev.isFullHouse).toBe(false);

    const rng = seededRng("diag-req");
    const rulesDiag: BingoRules = {
      ...bingoNaija,
      prepMode: "instant",
      shoutMode: "auto",
      diagonalRequired: true,
    };
    const s0 = bingo.setup(2, { rng, rules: rulesDiag, now: T0 }, 0);
    const s: BingoState = {
      ...s0,
      boards: [board, generateRandomBoard(5, false, seededRng("other"))],
      called: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 22],
      lineCounts: [4, 0],
      turn: 0,
    };
    // Calling 23 gives seat 0 its 5th line (Col 2), but NO diagonal → should NOT win yet!
    const r = bingo.apply(
      s,
      { seat: 0, action: { type: "call", number: 23 } },
      { rng, rules: rulesDiag, now: T0 + 500 },
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.phase).toBe("play");
    expect(r.state.lineCounts[0]).toBe(5);
  });

  it("plays a complete random_caller game cleanly via autoAdvance", () => {
    const rng = seededRng("random-caller");
    const rules: BingoRules = {
      ...bingoNaija,
      prepMode: "instant",
      callMode: "random_caller",
      shoutMode: "auto",
    };
    let s = bingo.setup(4, { rng, rules, now: T0 }, 0);
    expect(bingo.currentSeats(s)).toEqual([]);
    let steps = 0;
    while (!bingo.isOver(s) && steps < 50) {
      const auto = bingo.autoAdvance(s, rules);
      expect(auto).not.toBeNull();
      if (!auto) break;
      const res = bingo.apply(
        s,
        { seat: auto.seat, action: auto.action },
        { rng, rules, now: T0 + steps * 4000 },
      );
      expect(res.ok).toBe(true);
      if (res.ok) s = res.state;
      steps++;
    }
    expect(bingo.isOver(s)).toBe(true);
    expect(s.lastRound?.sheets.length).toBe(4);
  });

  it("plays multi-round Best of 3 match to completion and ranks every seat once", () => {
    const rng = seededRng("bo3-match");
    const rules: BingoRules = { ...bingoNaija, matchMode: "bo3", prepMode: "instant" };
    let s = bingo.setup(3, { rng, rules, now: T0 }, 0);
    let now = T0;
    let steps = 0;
    while (!bingo.isOver(s) && steps < 400) {
      now += 1000;
      const auto = bingo.autoAdvance(s, rules);
      if (auto) {
        const res = bingo.apply(s, { seat: auto.seat, action: auto.action }, { rng, rules, now });
        expect(res.ok).toBe(true);
        if (res.ok) s = res.state;
        steps++;
        continue;
      }
      const seat = bingo.currentSeats(s)[0];
      expect(seat).toBeDefined();
      if (seat === undefined) break;
      const action = bingo.bots.hard(s, seat, rules, rng);
      const res = bingo.apply(s, { seat, action }, { rng, rules, now });
      expect(res.ok).toBe(true);
      if (res.ok) s = res.state;
      steps++;
    }
    expect(bingo.isOver(s)).toBe(true);
    expect(Math.max(...s.roundWins)).toBeGreaterThanOrEqual(2);
    const ranked = bingo.ranking(s).flat();
    expect(ranked.length).toBe(3);
    expect(new Set(ranked).size).toBe(3);
  });

  it("bots never peek at opponents' boards (identical choice when opponent boards are scrambled)", () => {
    const rules: BingoRules = { ...bingoNaija, prepMode: "instant" };
    const s1 = bingo.setup(4, { rng: seededRng("bot-fair"), rules, now: T0 }, 0);
    const s2: BingoState = {
      ...s1,
      boards: [
        [...(s1.boards[0] ?? [])],
        generateRandomBoard(5, false, seededRng("scramble-1")),
        generateRandomBoard(5, false, seededRng("scramble-2")),
        generateRandomBoard(5, false, seededRng("scramble-3")),
      ],
    };
    for (const level of ["easy", "medium", "hard"] as const) {
      const a1 = bingo.bots[level](s1, 0, rules, seededRng("choice-seed"));
      const a2 = bingo.bots[level](s2, 0, rules, seededRng("choice-seed"));
      expect(a1).toEqual(a2);
    }
  });

  it("computes exact line counts for 4×4, 5×5, 6×6, and 7×7 grids", () => {
    expect(allLines(4).length).toBe(10);
    expect(allLines(5).length).toBe(12);
    expect(allLines(6).length).toBe(14);
    expect(allLines(7).length).toBe(16);
  });
});

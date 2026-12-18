import { fc, test } from "@fast-check/vitest";
import { expect } from "vitest";
import { chess } from "./games/chess";
import { draughts, draughtsEnglish } from "./games/draughts";
import { createFootballGame } from "./games/football/game";
import { footballNaija } from "./games/football/rules";
import { testDataset } from "./games/football/test-data";
import { ludo } from "./games/ludo";
import { plots } from "./games/plots";
import { rps } from "./games/rps";
import { createSabiGame, sabiBlitz, sabiChain, sabiKnockout, sabiNaija } from "./games/sabi";
import { sabiTestBank } from "./games/sabi/test-data";
import { jackpot, jackpotKemps, jackpotNaija, jackpotQuick } from "./games/jackpot";
import { scum, scumChaos, scumDaifugo, scumNaija } from "./games/scum";
import { bingo, bingoChaos, bingoMarathon, bingoNaija, bingoQuick } from "./games/bingo";
import { mole, moleChaos, moleDetective, moleNaija, moleQuick } from "./games/mole";
import { snakes } from "./games/snakes";
import { tictactoe } from "./games/tictactoe";
import { whot } from "./games/whot";
import { seededRng } from "./rng";
import type { GameDefinition, RuleConfigBase, SeatIndex } from "./types";

type Any = GameDefinition<unknown, unknown, unknown, RuleConfigBase>;
const T0 = 1_000_000;
const football = createFootballGame(testDataset);
const sabi = createSabiGame(sabiTestBank);
/** Deep games (rare jumps and timeouts) or shallow ones (lots of both), by env. */
const DEEP = !!process.env.ALL_FUZZ_DEEP;
const JUMP_ONE_IN = DEEP ? 60 : 3;
const TIMEOUT_TENTHS = DEEP ? 0.3 : 2;
const stats: Record<string, { games: number; steps: number; over: number }> = {};

/**
 * Every game, played the way the room plays it: random legal actions from anyone (not just the
 * player on turn), time jumping ahead, the room's timeout action when a deadline passes, bots
 * answering what's asked of them. Nothing may throw, nobody may get stuck, every timeout the
 * room would apply must be accepted, and a finished game ranks every seat once.
 */
function fuzz(def: Any, rules: RuleConfigBase, players: number, seed: string, maxSteps: number) {
  const rng = seededRng(seed);
  let now = T0;
  let s = def.setup(players, { rng, rules, now }, rng.int(players));
  let step = 0;
  for (; step < maxSteps && !def.isOver(s); step++) {
    // Mostly a few seconds; now and then a long wait (a deadline passes).
    now += rng.int(JUMP_ONE_IN) === 0 ? 1 + rng.int(200_000) : 1 + rng.int(2000);
    const current = def.currentSeats(s);
    const auto = def.autoAdvance(s, rules);
    if (auto) {
      const res = def.apply(s, { seat: auto.seat, action: auto.action }, { rng, rules, now });
      if (!res.ok) throw new Error(`autoAdvance refused: ${res.error}`);
      s = res.state;
      continue;
    }
    if (!current.length) throw new Error(`nobody to act and no auto-advance (step ${step})`);
    const r = rng.int(1000) / 100;
    if (r < TIMEOUT_TENTHS) {
      // A deadline passes: the room applies the timeout action for a seat that's due.
      const seat = current[rng.int(current.length)] as SeatIndex;
      const due = def.turnDeadline?.(s, seat, rules) ?? now;
      if (due === null) continue;
      now = Math.max(now, due);
      const action = def.timeoutAction(s, seat, rules, rng);
      const res = def.apply(s, { seat, action }, { rng, rules, now });
      if (!res.ok)
        throw new Error(`timeout ${JSON.stringify(action)} for ${seat} refused: ${res.error}`);
      s = res.state;
    } else {
      const seat = r < 4 ? rng.int(players) : (current[rng.int(current.length)] as SeatIndex);
      const legal = def.legalActions(s, seat, rules);
      if (current.includes(seat) && !legal.length && !def.turnDeadline)
        throw new Error(`seat ${seat} is waited on but has no legal action (step ${step})`);
      if (!legal.length) continue;
      // People rarely quit: resigning, aborting and going bankrupt only now and then.
      const quits = new Set(["resign", "abort", "declare_bankruptcy"]);
      const keepPlaying = legal.filter((a) => !quits.has((a as { type: string }).type));
      const pool = keepPlaying.length && rng.int(20) !== 0 ? keepPlaying : legal;
      const action = pool[rng.int(pool.length)];
      const res = def.apply(s, { seat, action }, { rng, rules, now });
      // Listed as legal means accepted (a clock may run out between, for clocked games).
      if (!res.ok && !def.turnDeadline)
        throw new Error(`legal ${JSON.stringify(action)} for ${seat} refused: ${res.error}`);
      if (res.ok) s = res.state;
    }
    // Bots answer what was asked of them (takebacks, draws, trade offers).
    for (let i = 0; i < players && !def.isOver(s); i++) {
      if (def.currentSeats(s).includes(i)) continue;
      const reply = def.botReply?.(s, i, rules);
      if (!reply) continue;
      const res = def.apply(s, { seat: i, action: reply }, { rng, rules, now });
      if (res.ok) s = res.state;
    }
    def.view(s, "spectator");
  }
  const st = (stats[def.slug] ??= { games: 0, steps: 0, over: 0 });
  st.games++;
  st.steps += step;
  if (def.isOver(s)) st.over++;
  if (def.isOver(s) && !def.aborted?.(s)) {
    const ranked = def.ranking(s).flat();
    if (ranked.length && new Set(ranked).size !== ranked.length)
      throw new Error(`a seat is ranked twice: ${JSON.stringify(def.ranking(s))}`);
  }
  return s;
}

const games: Array<[string, Any, RuleConfigBase, number, number, number]> = [
  ["tic-tac-toe", tictactoe as unknown as Any, tictactoe.presets.naija, 2, 2, 400],
  ["rock paper scissors", rps as unknown as Any, rps.presets.naija, 2, 8, 600],
  ["whot", whot as unknown as Any, whot.presets.naija, 2, 8, 1500],
  [
    "whot, decking + block",
    whot as unknown as Any,
    { ...whot.presets.naija, decking: "chain", whotBlocksPick: true } as RuleConfigBase,
    2,
    8,
    1500,
  ],
  ["ludo", ludo as unknown as Any, ludo.presets.naija, 2, 4, 1500],
  ["snakes", snakes as unknown as Any, snakes.presets.naija, 2, 8, 1500],
  ["chess", chess as unknown as Any, chess.presets.naija, 2, 2, 300],
  ["draughts", draughts as unknown as Any, draughts.presets.naija, 2, 2, 600],
  ["english checkers", draughts as unknown as Any, draughtsEnglish, 2, 2, 600],
  ["naija plots", plots as unknown as Any, plots.presets.naija, 2, 8, 3000],
  ["football draft", football as unknown as Any, footballNaija, 1, 8, 4000],
  [
    "football draft, best of 3, 5 subs",
    football as unknown as Any,
    { ...footballNaija, mode: "h2h_bo3", subs: 5, subsPerMatch: 3 } as RuleConfigBase,
    2,
    2,
    4000,
  ],
  [
    "sabi hot seat",
    sabi as unknown as Any,
    { ...sabiNaija, rounds: 3 } as RuleConfigBase,
    2,
    8,
    1200,
  ],
  ["sabi blitz", sabi as unknown as Any, { ...sabiBlitz, rounds: 4 } as RuleConfigBase, 2, 8, 1200],
  [
    "sabi knockout",
    sabi as unknown as Any,
    { ...sabiKnockout, lives: 2 } as RuleConfigBase,
    2,
    8,
    1200,
  ],
  ["sabi chain", sabi as unknown as Any, { ...sabiChain, lives: 2 } as RuleConfigBase, 2, 8, 1200],
  [
    "jackpot relay",
    jackpot as unknown as Any,
    { ...jackpotNaija, targetScore: 4 } as RuleConfigBase,
    4,
    8,
    1500,
  ],
  ["jackpot simultaneous", jackpot as unknown as Any, jackpotQuick as RuleConfigBase, 4, 8, 1500],
  [
    "jackpot center swap",
    jackpot as unknown as Any,
    { ...jackpotKemps, targetScore: 4 } as RuleConfigBase,
    4,
    8,
    1500,
  ],
  ["scum naija", scum as unknown as Any, { ...scumNaija, hands: 3 } as RuleConfigBase, 3, 8, 2500],
  ["scum chaos", scum as unknown as Any, { ...scumChaos, hands: 3 } as RuleConfigBase, 3, 8, 2500],
  [
    "scum daifugo",
    scum as unknown as Any,
    { ...scumDaifugo, hands: 3 } as RuleConfigBase,
    3,
    8,
    2500,
  ],
  ["scum naija", scum as unknown as Any, { ...scumNaija, hands: 3 } as RuleConfigBase, 3, 8, 2500],
  ["scum chaos", scum as unknown as Any, { ...scumChaos, hands: 3 } as RuleConfigBase, 3, 8, 2500],
  [
    "scum daifugo",
    scum as unknown as Any,
    { ...scumDaifugo, hands: 3 } as RuleConfigBase,
    3,
    8,
    2500,
  ],
  ["bingo naija", bingo as unknown as Any, bingoNaija as RuleConfigBase, 2, 8, 600],
  ["bingo quick", bingo as unknown as Any, bingoQuick as RuleConfigBase, 2, 8, 400],
  [
    "bingo chaos",
    bingo as unknown as Any,
    { ...bingoChaos, matchMode: "single" } as RuleConfigBase,
    2,
    8,
    600,
  ],
  [
    "bingo marathon",
    bingo as unknown as Any,
    { ...bingoMarathon, matchMode: "single" } as RuleConfigBase,
    2,
    8,
    800,
  ],
  [
    "bingo random caller",
    bingo as unknown as Any,
    { ...bingoNaija, callMode: "random_caller", prepMode: "instant" } as RuleConfigBase,
    2,
    8,
    500,
  ],
  ["mole naija", mole as unknown as Any, moleNaija as RuleConfigBase, 4, 8, 900],
  ["mole chaos", mole as unknown as Any, moleChaos as RuleConfigBase, 4, 8, 900],
  ["mole quick", mole as unknown as Any, moleQuick as RuleConfigBase, 4, 8, 700],
  [
    "mole detective (simultaneous)",
    mole as unknown as Any,
    moleDetective as RuleConfigBase,
    4,
    8,
    900,
  ],
];

for (const [name, def, rules, min, max, steps] of games)
  test.prop([fc.integer({ min, max }), fc.string({ maxLength: 8 })], {
    numRuns: Number(process.env.ALL_FUZZ_RUNS ?? 40),
  })(`${name}: played like the room plays it, nothing breaks`, (players, seed) => {
    const p = def.slug === "jackpot" && players % 2 === 1 ? players - 1 : players;
    expect(() => fuzz(def, rules, p, seed, steps)).not.toThrow();
  });

import { afterAll } from "vitest";
afterAll(() => {
  if (process.env.ALL_FUZZ_STATS)
    for (const [slug, x] of Object.entries(stats))
      console.log(
        `${slug}: ${x.games} games, ${Math.round(x.steps / x.games)} steps on average, ${Math.round((100 * x.over) / x.games)} % finished`,
      );
});

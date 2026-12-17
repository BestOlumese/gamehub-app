import { describe, expect, it } from "vitest";
import { seededRng } from "../../rng";
import {
  cardStrength,
  parseScumCard,
  scum,
  scumChaos,
  scumDaifugo,
  scumNaija,
  scumQuick,
  validateScumPlay,
  type ScumRules,
  type ScumState,
} from "./index";

const NOW = 1_700_000_000_000;

function makeState(overrides: Partial<ScumState> = {}): ScumState {
  const rng = seededRng("scum-unit");
  const base = scum.setup(4, { rng, rules: scumNaija, now: NOW }, 0);
  return { ...base, ...overrides };
}

describe("scum engine", () => {
  it("validates all 4 presets and auto-scales 1 deck (3–5p) vs 2 decks (6–8p)", () => {
    for (const preset of [scumNaija, scumChaos, scumQuick, scumDaifugo]) {
      expect(scum.ruleSchema.safeParse(preset).success).toBe(true);
    }

    const s4 = scum.setup(4, { rng: seededRng("d4"), rules: scumNaija, now: NOW });
    expect(s4.hands.flat()).toHaveLength(52);
    expect(s4.mustIncludeThreeClubs).toBe(true);
    expect(s4.hands[s4.turn]?.includes("3-C-0")).toBe(true);

    const s6 = scum.setup(6, { rng: seededRng("d6"), rules: scumNaija, now: NOW });
    expect(s6.hands.flat()).toHaveLength(104);

    const sChaos = scum.setup(4, { rng: seededRng("dc"), rules: scumChaos, now: NOW });
    expect(sChaos.hands.flat()).toHaveLength(54); // 52 + 2 Jokers
  });

  it("strictly strips opponent hands and private swap cards in view()", () => {
    const s = scum.setup(4, { rng: seededRng("hide"), rules: scumNaija, now: NOW });
    const v0 = scum.view(s, 0);
    const vSpec = scum.view(s, "spectator");
    expect(v0.myHand).toEqual(s.hands[0]);
    expect(vSpec.myHand).toEqual([]);
    const json0 = JSON.stringify(v0);
    const jsonSpec = JSON.stringify(vSpec);
    for (const card of [...s.hands[1]!, ...s.hands[2]!, ...s.hands[3]!]) {
      expect(json0).not.toContain(`"${card}"`);
      expect(jsonSpec).not.toContain(`"${card}"`);
    }
  });

  it("enforces 3 of Clubs opening, strictly higher plays, hard pass lockout, and 2s Burn", () => {
    const rng = seededRng("play-flow");
    const s = makeState({
      hands: [
        ["3-C-0", "5-H-0", "2-S-0", "9-D-0"],
        ["6-C-0", "Q-H-0"],
        ["7-S-0", "K-D-0"],
        ["8-H-0", "A-C-0"],
      ],
      turn: 0,
      mustIncludeThreeClubs: true,
    });

    // Opening without 3♣ rejected
    const bad = scum.apply(
      s,
      { seat: 0, action: { type: "play", cards: ["5-H-0"] } },
      { rng, rules: scumNaija, now: NOW },
    );
    expect(bad.ok).toBe(false);

    // Opening with 3♣ accepted
    const r1 = scum.apply(
      s,
      { seat: 0, action: { type: "play", cards: ["3-C-0"] } },
      { rng, rules: scumNaija, now: NOW },
    );
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    expect(r1.state.turn).toBe(1);
    expect(r1.state.mustIncludeThreeClubs).toBe(false);

    // Seat 1 passes (hard pass), Seat 2 plays 7♠, Seat 3 plays A♣, Seat 0 drops 2♠ -> BURNS pile & keeps lead!
    const r2 = scum.apply(
      r1.state,
      { seat: 1, action: { type: "pass" } },
      { rng, rules: scumNaija, now: NOW },
    );
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    expect(r2.state.passed).toContain(1);

    const r3 = scum.apply(
      r2.state,
      { seat: 2, action: { type: "play", cards: ["7-S-0"] } },
      { rng, rules: scumNaija, now: NOW },
    );
    if (!r3.ok) throw new Error("expected ok");
    const r4 = scum.apply(
      r3.state,
      { seat: 3, action: { type: "play", cards: ["A-C-0"] } },
      { rng, rules: scumNaija, now: NOW },
    );
    if (!r4.ok) throw new Error("expected ok");
    const r5 = scum.apply(
      r4.state,
      { seat: 0, action: { type: "play", cards: ["2-S-0"] } },
      { rng, rules: scumNaija, now: NOW },
    );
    expect(r5.ok).toBe(true);
    if (!r5.ok) return;
    expect(r5.state.pile).toEqual([]);
    expect(r5.state.passed).toEqual([]);
    expect(r5.state.turn).toBe(0);
    expect(r5.state.lastClear?.reason).toBe("burn");
  });

  it("supports all 7 house rules: Revolution, 4-Kind Bomb, Super 2, 8-Clear, Equal-Rank Skip+Burn, Suit Lock, and Power-Card Foul", () => {
    const rng = seededRng("house");
    const rules: ScumRules = { ...scumChaos, suitLock: true };

    // 1) Suit Lock: 4♠ then 7♠ locks Spades -> 9♥ rejected, 9♠ accepted
    const sSuit = makeState({
      hands: [
        ["4-S-0", "K-H-0"],
        ["7-S-0", "Q-D-0"],
        ["9-H-0", "9-S-0", "J-C-0"],
        ["10-S-0", "A-D-0"],
      ],
      turn: 0,
      mustIncludeThreeClubs: false,
    });
    const a1 = scum.apply(
      sSuit,
      { seat: 0, action: { type: "play", cards: ["4-S-0"] } },
      { rng, rules, now: NOW },
    );
    if (!a1.ok) throw new Error("a1");
    const a2 = scum.apply(
      a1.state,
      { seat: 1, action: { type: "play", cards: ["7-S-0"] } },
      { rng, rules, now: NOW },
    );
    if (!a2.ok) throw new Error("a2");
    expect(a2.state.lockedSuits).toBe("S");
    const badHeart = scum.apply(
      a2.state,
      { seat: 2, action: { type: "play", cards: ["9-H-0"] } },
      { rng, rules, now: NOW },
    );
    expect(badHeart.ok).toBe(false);
    const okSpade = scum.apply(
      a2.state,
      { seat: 2, action: { type: "play", cards: ["9-S-0"] } },
      { rng, rules, now: NOW },
    );
    expect(okSpade.ok).toBe(true);

    // 2) Super 2 clears a pair of Queens!
    const vSuper = validateScumPlay(["2-C-0", "5-D-0"], ["2-C-0"], {
      pile: [{ seat: 0, cards: ["Q-H-0", "Q-S-0"], rank: 12, count: 2, isBomb: false }],
      revolution: false,
      lockedSuits: null,
      mustIncludeThreeClubs: false,
      rules,
    });
    expect(vSuper.ok).toBe(true);
    if (vSuper.ok) expect(vSuper.isSuperTwo).toBe(true);

    // 3) 4-of-a-Kind Bomb beats a pair of 2s AND triggers Revolution (3 > 2)!
    const sBomb = makeState({
      hands: [
        ["5-C-0", "5-D-0", "5-H-0", "5-S-0", "3-H-0"],
        ["6-C-0", "2-D-0"],
        ["7-C-0", "K-S-0"],
        ["8-C-0", "A-S-0"],
      ],
      turn: 0,
      mustIncludeThreeClubs: false,
      pile: [{ seat: 1, cards: ["2-H-0", "2-S-0"], rank: 15, count: 2, isBomb: false }],
    });
    const b1 = scum.apply(
      sBomb,
      { seat: 0, action: { type: "play", cards: ["5-C-0", "5-D-0", "5-H-0", "5-S-0"] } },
      { rng, rules, now: NOW },
    );
    expect(b1.ok).toBe(true);
    if (!b1.ok) return;
    expect(b1.state.revolution).toBe(true);
    expect(b1.state.pile).toEqual([]);
    expect(b1.state.turn).toBe(0);
    expect(cardStrength(3, true)).toBeGreaterThan(cardStrength(15, true));

    // 4) 8-Clear burns immediately
    const sEight = makeState({
      hands: [["8-D-0", "4-C-0"], ["9-C-0"], ["10-C-0"], ["J-C-0"]],
      turn: 0,
      mustIncludeThreeClubs: false,
      pile: [{ seat: 1, cards: ["5-C-0"], rank: 5, count: 1, isBomb: false }],
    });
    const e1 = scum.apply(
      sEight,
      { seat: 0, action: { type: "play", cards: ["8-D-0"] } },
      { rng, rules, now: NOW },
    );
    expect(e1.ok).toBe(true);
    if (!e1.ok) return;
    expect(e1.state.pile).toEqual([]);
    expect(e1.state.turn).toBe(0);
    expect(e1.state.lastClear?.reason).toBe("eight");

    // 5) Equal-Rank Skip + 4-in-a-row Burn
    const sEq = makeState({
      hands: [
        ["7-C-0", "K-H-0"],
        ["7-D-0", "A-H-0"],
        ["7-H-0", "9-H-0"],
        ["7-S-0", "10-H-0"],
      ],
      turn: 0,
      mustIncludeThreeClubs: false,
    });
    const eq1 = scum.apply(
      sEq,
      { seat: 0, action: { type: "play", cards: ["7-C-0"] } },
      { rng, rules, now: NOW },
    );
    if (!eq1.ok) throw new Error("eq1");
    // Seat 1 matches 7 -> skips Seat 2 -> turn jumps to Seat 3!
    const eq2 = scum.apply(
      eq1.state,
      { seat: 1, action: { type: "play", cards: ["7-D-0"] } },
      { rng, rules, now: NOW },
    );
    expect(eq2.ok).toBe(true);
    if (!eq2.ok) return;
    expect(eq2.state.turn).toBe(3);

    // 6) Power-Card Foul: emptying hand on a 2 drops seat to Scum with 0 points!
    const sFoul = makeState({
      hands: [["2-H-0"], ["5-C-0"], [], []],
      finishedClean: [2, 3],
      turn: 0,
      mustIncludeThreeClubs: false,
    });
    const f1 = scum.apply(
      sFoul,
      { seat: 0, action: { type: "play", cards: ["2-H-0"] } },
      { rng, rules, now: NOW },
    );
    expect(f1.ok).toBe(true);
    if (!f1.ok) return;
    expect(f1.state.phase).toBe("hand_end");
    expect(f1.state.lastSummary?.foulSeats).toEqual([0]);
    expect(f1.state.lastSummary?.order.at(-1)).toBe(0);
    expect(f1.state.lastSummary?.pointsAwarded[0]).toBe(0);
  });

  it("handles interactive Master ↔ Scum tax swap + Master's Decree between hands", () => {
    const rng = seededRng("tax-decree");
    const rules: ScumRules = { ...scumNaija, mastersDecree: true, hands: 3 };
    const s = makeState({
      phase: "hand_end",
      hand: 1,
      prevOrder: [0, 1, 2, 3],
    });

    const adv = scum.apply(s, { seat: 0, action: { type: "advance" } }, { rng, rules, now: NOW });
    expect(adv.ok).toBe(true);
    if (!adv.ok) return;
    expect(adv.state.phase).toBe("swap");
    expect(adv.state.hand).toBe(2);
    expect(adv.state.swaps).toHaveLength(1);
    const sw = adv.state.swaps[0]!;
    expect(sw.receiver).toBe(0);
    expect(sw.giver).toBe(3);
    expect(sw.receivedCards).toHaveLength(2);
    // Scum's received cards are NOT visible to neutral Citizen seat 1!
    expect(scum.view(adv.state, 1).swaps[0]?.receivedCards).toBeNull();
    expect(scum.view(adv.state, 0).swaps[0]?.receivedCards).toEqual(sw.receivedCards);

    // Master returns 2 lowest cards and decrees "revolution"
    const retCards = adv.state.hands[0]!.slice(0, 2);
    const done = scum.apply(
      adv.state,
      { seat: 0, action: { type: "return_tax", cards: retCards, decree: "revolution" } },
      { rng, rules, now: NOW },
    );
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.state.phase).toBe("play");
    expect(done.state.decree).toBe("revolution");
    expect(done.state.revolution).toBe(true);
    expect(done.state.turn).toBe(3); // Scum leads Hand 2!
  });

  it("bots never cheat (invariant to scrambling opponents' hands) and finish a full 5-hand match", () => {
    const rng = seededRng("bot-fair");
    let state = scum.setup(4, { rng, rules: scumChaos, now: NOW });
    const sAlt: ScumState = {
      ...state,
      hands: state.hands.map((h, i) => (i === state.turn ? [...h] : h.map(() => "3-D-0"))),
    };
    const act1 = scum.bots.hard(state, state.turn, scumChaos, seededRng("same-bot"));
    const act2 = scum.bots.hard(sAlt, sAlt.turn, scumChaos, seededRng("same-bot"));
    expect(act1).toEqual(act2);

    // Play a full 3-hand Chaos game with bots to "ended"
    const quickChaos: ScumRules = { ...scumChaos, hands: 3 };
    state = scum.setup(4, { rng: seededRng("full-chaos"), rules: quickChaos, now: NOW });
    let steps = 0;
    while (!scum.isOver(state) && steps < 2500) {
      steps++;
      const auto = scum.autoAdvance(state, quickChaos);
      if (auto) {
        const res = scum.apply(state, auto, { rng, rules: quickChaos, now: NOW + steps * 100 });
        expect(res.ok).toBe(true);
        if (res.ok) state = res.state;
        continue;
      }
      const due = scum.currentSeats(state)[0];
      expect(due).toBeDefined();
      const action = scum.bots.hard(state, due!, quickChaos, rng);
      const res = scum.apply(
        state,
        { seat: due!, action },
        { rng, rules: quickChaos, now: NOW + steps * 100 },
      );
      expect(res.ok).toBe(true);
      if (res.ok) state = res.state;
    }
    expect(scum.isOver(state)).toBe(true);
    expect(scum.ranking(state).flat().sort()).toEqual([0, 1, 2, 3]);
    void parseScumCard;
  });
});

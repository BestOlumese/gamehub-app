import { describe, expect, it } from "vitest";
import { seededRng } from "../../rng";
import {
  hasFourOfAKind,
  jackpot,
  jackpotChaos,
  jackpotKemps,
  jackpotNaija,
  jackpotQuick,
  partnerOf,
  teamOf,
} from "./index";

const T0 = 1_700_000_000_000;

function startPlay(players = 4, rules = jackpotNaija, seed = "jp-1") {
  const rng = seededRng(seed);
  let s = jackpot.setup(players, { rng, rules, now: T0 }, 0);
  // Lock every seat in huddle.
  for (let seat = 0; seat < players; seat++) {
    const r = jackpot.apply(
      s,
      { seat, action: { type: "lock_huddle" } },
      { rng, rules, now: T0 + 100 },
    );
    expect(r.ok).toBe(true);
    if (r.ok) s = r.state;
  }
  expect(s.phase).toBe("play");
  return { s, rng, rules };
}

describe("jackpot engine", () => {
  it("validates all presets against ruleSchema", () => {
    for (const preset of [jackpotNaija, jackpotQuick, jackpotKemps, jackpotChaos]) {
      expect(jackpot.ruleSchema.safeParse(preset).success).toBe(true);
    }
  });

  it("seats partners directly opposite each other for 4, 6, and 8 players", () => {
    expect(partnerOf(0, 4)).toBe(2);
    expect(partnerOf(1, 4)).toBe(3);
    expect(teamOf(0, 4)).toBe(teamOf(2, 4));
    expect(partnerOf(0, 6)).toBe(3);
    expect(partnerOf(2, 6)).toBe(5);
    expect(partnerOf(0, 8)).toBe(4);
    expect(partnerOf(3, 8)).toBe(7);
  });

  it("never leaks other seats' hands or other teams' secret signs in view()", () => {
    const rng = seededRng("secret-check");
    let s = jackpot.setup(4, { rng, rules: jackpotNaija, now: T0 }, 0);
    // Team 0 sets a distinct custom word; Team 1 sets cough + sip_drink.
    const r0 = jackpot.apply(
      s,
      { seat: 0, action: { type: "set_huddle", realSign: "custom", customWord: "zobo-secret-99" } },
      { rng, rules: jackpotNaija, now: T0 + 10 },
    );
    expect(r0.ok).toBe(true);
    if (r0.ok) s = r0.state;
    const r1 = jackpot.apply(
      s,
      { seat: 1, action: { type: "set_huddle", realSign: "cough", fakeSign: "sip_drink" } },
      { rng, rules: jackpotNaija, now: T0 + 20 },
    );
    expect(r1.ok).toBe(true);
    if (r1.ok) s = r1.state;

    // Seat 1 & spectator MUST NOT see Team 0's customWord or Seat 0's cards!
    const v1 = JSON.stringify(jackpot.view(s, 1));
    const vSpec = JSON.stringify(jackpot.view(s, "spectator"));
    expect(v1).not.toContain("zobo-secret-99");
    expect(vSpec).not.toContain("zobo-secret-99");
    expect(vSpec).not.toContain("cough");
    for (const card of s.hands[0] ?? []) {
      expect(v1).not.toContain(`"${card}"`);
      expect(vSpec).not.toContain(`"${card}"`);
    }
    // Seat 2 (Seat 0's partner!) DOES see Team 0's secret sign!
    expect(jackpot.view(s, 2).myTeamSign?.customWord).toBe("zobo-secret-99");
  });

  it("handles 5-Card Relay passing, noPassBack, Wild Whot, Jackpot!, Double Jackpot!, and Suspect!", () => {
    const rules = { ...jackpotNaija, noPassBack: true, wildWhot: 1 as const };
    const { s: s0, rng } = startPlay(4, rules, "relay-test");
    expect(s0.hands[0]).toHaveLength(5);
    expect(s0.hands[1]).toHaveLength(4);

    // Seat 0 passes first card to Seat 1.
    const passedCard = s0.hands[0]![0]!;
    const r1 = jackpot.apply(
      s0,
      { seat: 0, action: { type: "pass", card: passedCard } },
      { rng, rules, now: T0 + 500 },
    );
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    let s = r1.state;
    expect(s.holder).toBe(1);
    expect(s.hands[1]).toContain(passedCard);

    // noPassBack refuses Seat 1 immediately returning that exact card!
    const bad = jackpot.apply(
      s,
      { seat: 1, action: { type: "pass", card: passedCard } },
      { rng, rules, now: T0 + 600 },
    );
    expect(bad.ok).toBe(false);

    // Give Seat 2 four matching shapes (3 circles + 1 Wild Whot 20!).
    s.hands[2] = ["circle-1-0", "circle-2-0", "circle-3-0", "whot-20-a"];
    expect(hasFourOfAKind(s.hands[2])).toBe(true);

    // Seat 0 calls Jackpot for partner Seat 2 → Pair A scores +1!
    const jp = jackpot.apply(
      s,
      { seat: 0, action: { type: "call_jackpot" } },
      { rng, rules, now: T0 + 900 },
    );
    expect(jp.ok).toBe(true);
    if (!jp.ok) return;
    expect(jp.state.scores[0]).toBe(1);
    expect(jp.state.reveal?.kind).toBe("jackpot");

    // Advance into Round 2 and test Double Jackpot (+2)!
    const adv = jackpot.apply(
      jp.state,
      { seat: 0, action: { type: "advance" } },
      { rng, rules, now: T0 + 4500 },
    );
    expect(adv.ok).toBe(true);
    if (!adv.ok) return;
    s = adv.state;
    s.hands[0] = ["star-1-0", "star-2-0", "star-3-0", "star-4-0"];
    s.hands[2] = ["cross-1-0", "cross-2-0", "cross-3-0", "cross-5-0"];
    const djp = jackpot.apply(
      s,
      { seat: 2, action: { type: "call_jackpot", double: true } },
      { rng, rules, now: T0 + 5000 },
    );
    expect(djp.ok).toBe(true);
    if (!djp.ok) return;
    expect(djp.state.scores[0]).toBe(3); // 1 + 2
    expect(djp.state.reveal?.kind).toBe("double_jackpot");
  });

  it("enforces Exact Seat Suspect, Strict Signal-Only Suspect, and triggers Sign-Swap Huddle when caught", () => {
    const rules = { ...jackpotNaija, strictSignalOnly: true, huddleFrequency: "caught" as const };
    const { s: s0, rng } = startPlay(4, rules, "suspect-test");
    const s = { ...s0, hands: s0.hands.map((h) => [...h]) };
    s.hands[2] = ["square-1-0", "square-2-0", "square-3-0", "square-5-0"];

    // Before Seat 2 signals, Strict Signal-Only Suspect fails!
    const early = jackpot.apply(
      s,
      { seat: 1, action: { type: "call_suspect", targetSeat: 2 } },
      { rng, rules, now: T0 + 1000 },
    );
    expect(early.ok).toBe(true);
    if (!early.ok) return;
    expect(early.state.reveal?.kind).toBe("suspect_wrong");

    // Once Seat 2 signals, Seat 1 catches them and triggers Sign-Swap Huddle for Team 0!
    const sig = jackpot.apply(
      s,
      { seat: 2, action: { type: "signal", signal: "wink" } },
      { rng, rules, now: T0 + 1200 },
    );
    expect(sig.ok).toBe(true);
    if (!sig.ok) return;
    const caught = jackpot.apply(
      sig.state,
      { seat: 1, action: { type: "call_suspect", targetSeat: 2 } },
      { rng, rules, now: T0 + 1500 },
    );
    expect(caught.ok).toBe(true);
    if (!caught.ok) return;
    expect(caught.state.reveal?.kind).toBe("suspect_caught");
    expect(caught.state.scores[1]).toBe(1);
    const next = jackpot.apply(
      caught.state,
      { seat: 0, action: { type: "advance" } },
      { rng, rules, now: T0 + 5000 },
    );
    expect(next.ok).toBe(true);
    if (next.ok) {
      expect(next.state.phase).toBe("huddle");
      expect(next.state.huddleTeams).toEqual([0]);
    }
  });

  it("supports Simultaneous Pass and Center 4 Swap (Classic deck) across 6 and 8 players", () => {
    const sim = startPlay(6, jackpotQuick, "sim-6p");
    let s = sim.s;
    for (let seat = 0; seat < 6; seat++) {
      const r = jackpot.apply(
        s,
        { seat, action: { type: "pass", card: s.hands[seat]![0]! } },
        { rng: sim.rng, rules: jackpotQuick, now: T0 + 200 + seat },
      );
      expect(r.ok).toBe(true);
      if (r.ok) s = r.state;
    }
    expect(s.roundPasses).toBe(6);
    expect(s.hands.every((h) => h.length === 4)).toBe(true);

    const kemps = startPlay(8, jackpotKemps, "kemps-8p");
    expect(kemps.s.center).toHaveLength(4);
    const sw = jackpot.apply(
      kemps.s,
      {
        seat: kemps.s.holder,
        action: {
          type: "swap_center",
          handCard: kemps.s.hands[kemps.s.holder]![0]!,
          centerIndex: 0,
        },
      },
      { rng: kemps.rng, rules: jackpotKemps, now: T0 + 300 },
    );
    expect(sw.ok).toBe(true);
  });

  it("bots never cheat: scrambling other seats' hidden hands does not change bot decisions", () => {
    const { s } = startPlay(4, jackpotNaija, "bot-fair");
    const scrambled = {
      ...s,
      hands: s.hands.map((h, i) =>
        i === 0 ? [...h] : ["circle-1-0", "circle-2-0", "circle-3-0", "circle-4-0"],
      ),
    };
    const a1 = jackpot.bots.hard(s, 0, jackpotNaija, seededRng("b1"));
    const a2 = jackpot.bots.hard(scrambled, 0, jackpotNaija, seededRng("b1"));
    expect(a1).toEqual(a2);
  });
});

import { describe, expect, it } from "vitest";
import { seededRng } from "../../rng";
import {
  createSabiGame,
  evaluateChainGuess,
  evaluateGuess,
  maskAnswer,
  normalizeAnswer,
  sabiBlitz,
  sabiChain,
  sabiKnockout,
  sabiNaija,
  sabiRulesSchema,
} from "./index";
import { sabiTestBank } from "./test-data";

describe("Sabi autocorrect matcher", () => {
  const q = {
    kind: "qa" as const,
    answer: "Calabar",
    aliases: ["Canaan City"],
  };

  it("normalizes accents, punctuation, articles, and shorthand", () => {
    expect(normalizeAnswer("The United Kingdom!")).toBe("united kingdom");
    expect(normalizeAnswer("UK")).toBe("united kingdom");
    expect(normalizeAnswer("Beyoncé")).toBe("beyonce");
    expect(normalizeAnswer("Seven")).toBe("7");
  });

  it("handles Forgiving, Standard, and Strict autocorrect tiers cleanly", () => {
    expect(evaluateGuess("calabar", q, "strict")).toMatchObject({
      status: "correct",
      via: "exact",
    });
    expect(evaluateGuess("Calabra", q, "standard")).toMatchObject({
      status: "correct",
      via: "typo",
    });
    expect(evaluateGuess("Calabra", q, "strict")).toEqual({ status: "close", hint: "spelling" });
    expect(evaluateGuess("Canaan City", q, "strict")).toMatchObject({
      status: "correct",
      via: "alias",
    });
    expect(evaluateGuess("Kalabarr", q, "forgiving")).toMatchObject({ status: "correct" });
    expect(evaluateGuess("Ibadan", q, "forgiving")).toEqual({ status: "wrong" });
  });

  it("rejects repeated answers in Chain mode", () => {
    const valid = ["Jollof rice", "Egusi", "Suya"];
    const first = evaluateChainGuess("jollfo rice", valid, [], "standard");
    expect(first).toMatchObject({ status: "correct", matched: "Jollof rice" });
    if (first.status === "correct") {
      const dup = evaluateChainGuess("Jollof rice", valid, [first.norm], "standard");
      expect(dup).toEqual({ status: "duplicate", matched: "Jollof rice" });
    }
  });

  it("masks answers cleanly for the Hint lifeline", () => {
    expect(maskAnswer("Calabar")).toBe("C _ _ _ _ _ R");
  });
});

describe("Sabi game engine", () => {
  const sabi = createSabiGame(sabiTestBank);
  const T0 = 1_700_000_000_000;

  it("validates every preset against sabiRulesSchema", () => {
    for (const preset of Object.values(sabi.presets)) {
      expect(sabiRulesSchema.safeParse(preset).success).toBe(true);
    }
  });

  it("NEVER leaks answer, aliases, deck, or secret wagers in view()", () => {
    const rng = seededRng("leak-check");
    const rules = { ...sabiNaija, rounds: 1, bonusChain: false, finalWager: true };
    let s = sabi.setup(3, { rules, rng, now: T0 });
    const secretAnswer = s.current!.item.answer;
    const serialized = JSON.stringify(sabi.view(s, 0));
    const spectator = JSON.stringify(sabi.view(s, "spectator"));
    expect(serialized).not.toContain(secretAnswer);
    expect(spectator).not.toContain(secretAnswer);
    expect(serialized).not.toContain("deck");

    // Advance to wager phase and ensure seat 1's wager is hidden from seat 0.
    while (s.phase !== "wager" && !sabi.isOver(s)) {
      const auto = sabi.autoAdvance(s, rules);
      if (auto) {
        const r = sabi.apply(
          s,
          { seat: auto.seat, action: auto.action },
          { rules, rng, now: T0 + 5000 },
        );
        expect(r.ok).toBe(true);
        if (r.ok) s = r.state;
        continue;
      }
      const seat = sabi.currentSeats(s)[0]!;
      const r = sabi.apply(
        s,
        { seat, action: { type: "submit", text: s.current!.item.answer } },
        { rules, rng, now: T0 + 1000 },
      );
      expect(r.ok).toBe(true);
      if (r.ok) s = r.state;
    }
    expect(s.phase).toBe("wager");
    const w1 = sabi.apply(
      s,
      { seat: 1, action: { type: "set_wager", amount: 50 } },
      { rules, rng, now: T0 + 2000 },
    );
    expect(w1.ok).toBe(true);
    if (w1.ok) {
      const v0 = sabi.view(w1.state, 0);
      expect(v0.wagerLocked[1]).toBe(true);
      expect(v0.wagersShown).toBeNull();
      expect(v0.myWager).toBeNull();
      expect(sabi.view(w1.state, 1).myWager).toBe(50);
    }
  });

  it("supports Hot Seat Rebound Steal, lifelines, streaks, and Multi-try nudges", () => {
    const rng = seededRng("steal-test");
    const rules = { ...sabiNaija, rounds: 2, bonusChain: false, finalWager: false };
    let s = sabi.setup(3, { rules, rng, now: T0 });
    const seat0 = sabi.currentSeats(s)[0]!;

    // Use Hint lifeline
    const h = sabi.apply(
      s,
      { seat: seat0, action: { type: "lifeline", kind: "hint" } },
      { rules, rng, now: T0 + 500 },
    );
    expect(h.ok).toBe(true);
    if (h.ok) {
      s = h.state;
      expect(sabi.view(s, seat0).current?.hintMask).toBeTruthy();
      expect(s.lifelines[seat0]?.hint).toBe(0);
    }

    // Wrong guess in Multi-try stays in question phase
    const w = sabi.apply(
      s,
      { seat: seat0, action: { type: "submit", text: "definitely wrong xyz" } },
      { rules, rng, now: T0 + 1000 },
    );
    expect(w.ok).toBe(true);
    if (w.ok) {
      s = w.state;
      expect(s.phase).toBe("question");
      expect(s.current?.guesses).toHaveLength(1);
    }

    // Pass opens Rebound Steal window for the other two players!
    const p = sabi.apply(
      s,
      { seat: seat0, action: { type: "pass" } },
      { rules, rng, now: T0 + 1500 },
    );
    expect(p.ok).toBe(true);
    if (p.ok) {
      s = p.state;
      expect(s.phase).toBe("steal");
      expect(sabi.currentSeats(s)).not.toContain(seat0);
      const stealer = sabi.currentSeats(s)[0]!;
      const st = sabi.apply(
        s,
        { seat: stealer, action: { type: "submit", text: s.current!.item.answer } },
        { rules, rng, now: T0 + 2000 },
      );
      expect(st.ok).toBe(true);
      if (st.ok) {
        expect(st.state.phase).toBe("reveal");
        expect(st.state.scores[stealer]).toBeGreaterThan(0);
        expect(st.state.stats[stealer]?.steals).toBe(1);
      }
    }
  });

  it("plays all 4 modes (Hot Seat, Blitz, Elimination, Chain) to completion with bots", () => {
    for (const preset of [sabiNaija, sabiBlitz, sabiKnockout, sabiChain]) {
      const rng = seededRng(`mode-${preset.mode}`);
      let now = T0;
      let s = sabi.setup(4, { rules: preset, rng, now });
      let guard = 0;
      while (!sabi.isOver(s) && guard++ < 800) {
        now += 1500;
        const auto = sabi.autoAdvance(s, preset);
        if (auto) {
          const r = sabi.apply(
            s,
            { seat: auto.seat, action: auto.action },
            { rules: preset, rng, now },
          );
          expect(r.ok).toBe(true);
          if (r.ok) s = r.state;
          continue;
        }
        const seat = sabi.currentSeats(s)[0]!;
        const act = sabi.bots.medium(s, seat, preset, rng);
        const r = sabi.apply(s, { seat, action: act }, { rules: preset, rng, now });
        expect(r.ok).toBe(true);
        if (r.ok) s = r.state;
      }
      expect(sabi.isOver(s), `mode ${preset.mode} did not terminate`).toBe(true);
      expect(sabi.ranking(s).flat().sort()).toEqual([0, 1, 2, 3]);
    }
  });
});

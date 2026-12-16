import type { BotLevel, Rng, SeatIndex } from "../../types";
import { normalizeAnswer } from "./matcher";
import type { SabiAction, SabiRules, SabiState } from "./types";

const ACCURACY: Record<BotLevel, Record<1 | 2 | 3, number>> = {
  easy: { 1: 0.56, 2: 0.36, 3: 0.2 },
  medium: { 1: 0.78, 2: 0.62, 3: 0.42 },
  hard: { 1: 0.92, 2: 0.82, 3: 0.68 },
};

const STEAL_CHANCE: Record<BotLevel, number> = {
  easy: 0.3,
  medium: 0.55,
  hard: 0.78,
};

const SILLY_MISSES = [
  "Not sure",
  "Maybe Lagos?",
  "Wait I know this",
  "Blanking out",
  "Pass please",
];

/** Pure Sabi bot for easy / medium / hard levels across all 4 modes. */
export function sabiBotAction(
  s: SabiState,
  seat: SeatIndex,
  rules: SabiRules,
  level: BotLevel,
  rng: Rng,
): SabiAction {
  if (s.phase === "pick_category") {
    const opts = s.pickOptions;
    const niche = opts[rng.int(Math.max(1, opts.length))] ?? "all";
    return { type: "pick_category", niche };
  }

  if (s.phase === "wager") {
    const score = Math.max(0, s.scores[seat] ?? 0);
    const max = Math.floor(score * 0.5);
    if (max <= 0) return { type: "set_wager", amount: 0 };
    const ratio = level === "hard" ? 0.85 : level === "medium" ? 0.55 : 0.3;
    const amount = Math.min(max, Math.max(0, Math.round((max * ratio) / 10) * 10));
    return { type: "set_wager", amount };
  }

  const cur = s.current;
  if (!cur) return { type: "pass" };

  // Rebound Steal: bots decide whether to buzz in or pass.
  if (s.phase === "steal") {
    if (rng.int(100) >= STEAL_CHANCE[level] * 100) return { type: "pass" };
    const hitRate = ACCURACY[level][cur.item.difficulty];
    const knows = rng.int(100) < hitRate * 100;
    if (cur.asChoice) {
      if (knows) return { type: "submit", choice: cur.correctChoice };
      const wrongs = cur.choices
        .map((_, idx) => idx)
        .filter((idx) => idx !== cur.correctChoice && !cur.eliminatedChoices.includes(idx));
      return { type: "submit", choice: wrongs[rng.int(Math.max(1, wrongs.length))] ?? 0 };
    }
    if (knows) return { type: "submit", text: cur.item.answer };
    return { type: "pass" };
  }

  // Chain mode / bonus chain: pick an unused valid answer based on skill level.
  if (cur.item.kind === "chain") {
    const used = new Set(cur.chainUsedNorm);
    const remaining = cur.item.aliases.filter((a) => !used.has(normalizeAnswer(a)));
    const decay = Math.max(0.2, 1 - cur.chainPassCount * 0.05);
    const hitRate = ACCURACY[level][cur.item.difficulty] * decay;
    if (remaining.length > 0 && rng.int(100) < hitRate * 100) {
      const pick = remaining[rng.int(remaining.length)] ?? remaining[0] ?? cur.item.answer;
      return { type: "submit", text: pick };
    }
    return { type: "pass" };
  }

  // Standard / TF / Number / Flag / Riddle question:
  const hitRate = ACCURACY[level][cur.item.difficulty];
  const knows = rng.int(100) < hitRate * 100;

  // Medium/Hard bots occasionally use a lifeline when unsure on Hot Seat.
  if (
    !knows &&
    rules.lifelines &&
    s.phase === "question" &&
    cur.hotSeat === seat &&
    level !== "easy"
  ) {
    const bag = s.lifelines[seat];
    if (
      !cur.asChoice &&
      (bag?.four_choices ?? 0) > 0 &&
      cur.choices.length >= 2 &&
      rng.int(3) === 0
    ) {
      return { type: "lifeline", kind: "four_choices" };
    }
    if (
      cur.asChoice &&
      (bag?.fifty_fifty ?? 0) > 0 &&
      cur.choices.length >= 4 &&
      !cur.eliminatedChoices.length &&
      rng.int(3) === 0
    ) {
      return { type: "lifeline", kind: "fifty_fifty" };
    }
  }

  if (cur.asChoice) {
    if (knows) return { type: "submit", choice: cur.correctChoice };
    const available = cur.choices
      .map((_, idx) => idx)
      .filter((idx) => !cur.eliminatedChoices.includes(idx));
    return { type: "submit", choice: available[rng.int(Math.max(1, available.length))] ?? 0 };
  }

  if (knows) {
    return { type: "submit", text: cur.item.answer };
  }

  // Wrong answer (in multi-try, occasionally toss a distractor or pass cleanly so bots never loop forever).
  if (cur.guesses.filter((g) => g.seat === seat).length >= 1) return { type: "pass" };
  const wrongText =
    cur.item.distractors[rng.int(Math.max(1, cur.item.distractors.length))] ??
    SILLY_MISSES[rng.int(SILLY_MISSES.length)] ??
    "Pass";
  return { type: "submit", text: wrongText };
}

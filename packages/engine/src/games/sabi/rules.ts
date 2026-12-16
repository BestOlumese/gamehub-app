import type { SabiRules } from "./types";

export const sabiNaija: SabiRules = {
  turnSeconds: 15,
  mode: "hot_seat",
  answerMode: "typed",
  multiTry: true,
  autocorrect: "standard",
  rounds: 5,
  lives: 3,
  difficulty: "escalating",
  niches: ["all"],
  reboundSteal: true,
  streaks: true,
  lifelines: true,
  categoryPick: "off",
  finalWager: true,
  bonusChain: true,
  mixedFormats: true,
  strictExam: false,
  customQuestions: [],
};

export const sabiNaijaCulture: SabiRules = {
  ...sabiNaija,
  niches: [
    "ng_states",
    "ng_history",
    "afrobeats",
    "nollywood",
    "ng_slang",
    "af_food",
    "af_football",
  ],
};

export const sabiBlitz: SabiRules = {
  ...sabiNaija,
  mode: "blitz",
  answerMode: "choice",
  rounds: 10,
  reboundSteal: false,
  bonusChain: false,
};

export const sabiKnockout: SabiRules = {
  ...sabiNaija,
  mode: "elimination",
  turnSeconds: 14,
  lives: 3,
  reboundSteal: false,
  finalWager: false,
  bonusChain: false,
};

export const sabiChain: SabiRules = {
  ...sabiNaija,
  mode: "chain",
  answerMode: "typed",
  turnSeconds: 12,
  lives: 3,
  reboundSteal: false,
  finalWager: false,
  lifelines: false,
  categoryPick: "off",
};

export function basePointsFor(difficulty: 1 | 2 | 3): number {
  return difficulty === 3 ? 200 : difficulty === 2 ? 150 : 100;
}

export function streakMultiplier(streak: number, enabled: boolean): number {
  if (!enabled) return 1;
  if (streak >= 5) return 3;
  if (streak >= 3) return 2;
  if (streak >= 2) return 1.5;
  return 1;
}

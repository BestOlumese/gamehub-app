import type { SabiQuestionItem } from "./types";

/** Self-contained test bank for pure engine unit & fuzz tests (zero external deps). */
export const sabiTestBank: readonly SabiQuestionItem[] = [
  ...Array.from({ length: 30 }, (_, i): SabiQuestionItem => ({
    id: `t-qa-${i}`,
    niche: i % 3 === 0 ? "ng_states" : i % 3 === 1 ? "anime" : "cooking",
    kind: i % 7 === 0 ? "flag" : i % 5 === 0 ? "number" : "qa",
    difficulty: ((i % 3) + 1) as 1 | 2 | 3,
    prompt: `Test question ${i}?`,
    answer: i % 5 === 0 ? `${1960 + i}` : `Calabar${i}`,
    aliases: i % 5 === 0 ? [] : [`Cala${i}`],
    distractors: [`WrongA${i}`, `WrongB${i}`, `WrongC${i}`],
    meta:
      i % 7 === 0
        ? { flagCode: "NG" }
        : i % 5 === 0
          ? { numberAnswer: 1960 + i, tolerance: 0 }
          : undefined,
    explanation: `Fact ${i}.`,
  })),
  {
    id: "t-chain-1",
    niche: "af_food",
    kind: "chain",
    difficulty: 1,
    prompt: "Name a Nigerian dish",
    answer: "Jollof rice",
    aliases: [
      "Jollof rice",
      "Egusi",
      "Suya",
      "Moi moi",
      "Akara",
      "Puff puff",
      "Eba",
      "Amala",
      "Afang",
      "Ogbono",
      "Boli",
      "Asun",
      "Kilishi",
      "Nkwobi",
      "Ewedu",
      "Gbegiri",
    ],
    distractors: [],
  },
  {
    id: "t-chain-2",
    niche: "anime",
    kind: "chain",
    difficulty: 1,
    prompt: "Name an anime",
    answer: "One Piece",
    aliases: [
      "One Piece",
      "Naruto",
      "Bleach",
      "Dragon Ball",
      "Jujutsu Kaisen",
      "Demon Slayer",
      "Attack on Titan",
      "Death Note",
      "Hunter x Hunter",
      "Solo Leveling",
      "Chainsaw Man",
    ],
    distractors: [],
  },
];

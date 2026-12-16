import type { SabiNicheId } from "../niches.ts";
import type { SabiQuestion, SabiQuestionKind, SabiQuestionMeta } from "../schema.ts";

export type RawQ = readonly [
  niche: SabiNicheId,
  diff: 1 | 2 | 3,
  prompt: string,
  answer: string,
  aliases: readonly string[],
  distractors: readonly [string, string, string],
  explanation?: string,
  kind?: SabiQuestionKind,
  meta?: SabiQuestionMeta,
];

export function expandPack(prefix: string, items: readonly RawQ[]): SabiQuestion[] {
  return items.map(
    ([niche, difficulty, prompt, answer, aliases, distractors, explanation, kind, meta], i) => ({
      id: `${prefix}-${i}`,
      niche,
      kind: kind ?? "qa",
      difficulty,
      prompt,
      answer,
      aliases: [...aliases],
      distractors: [...distractors],
      ...(meta ? { meta } : {}),
      ...(explanation ? { explanation } : {}),
      source: "curated",
    }),
  );
}

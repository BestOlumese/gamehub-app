import { z } from "zod";
import { SABI_NICHE_IDS } from "./niches.ts";

export const sabiQuestionKindSchema = z.enum(["qa", "tf", "number", "flag", "riddle", "chain"]);
export type SabiQuestionKind = z.infer<typeof sabiQuestionKindSchema>;

export const sabiNicheIdSchema = z.enum(SABI_NICHE_IDS as [string, ...string[]]);

export const sabiQuestionMetaSchema = z
  .object({
    flagCode: z.string().min(2).max(6).optional(),
    numberAnswer: z.number().optional(),
    tolerance: z.number().nonnegative().optional(),
    unit: z.string().max(24).optional(),
  })
  .optional();

export type SabiQuestionMeta = z.infer<typeof sabiQuestionMetaSchema>;

export const sabiQuestionSchema = z.object({
  id: z.string().min(2).max(120),
  niche: z.string().min(2).max(40),
  kind: sabiQuestionKindSchema,
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  prompt: z.string().min(4).max(320),
  answer: z.string().min(1).max(120),
  aliases: z.array(z.string().min(1).max(120)).max(250),
  distractors: z.array(z.string().min(1).max(120)).max(6),
  meta: sabiQuestionMetaSchema,
  explanation: z.string().max(280).optional(),
  source: z.enum(["curated", "wikidata", "opentriviaqa", "opentdb", "custom"]),
});

export type SabiQuestion = z.infer<typeof sabiQuestionSchema>;

export const sabiCustomQuestionSchema = z.object({
  prompt: z.string().trim().min(4).max(240),
  answer: z.string().trim().min(1).max(100),
  aliases: z.array(z.string().trim().min(1).max(100)).max(8).default([]),
  distractors: z.array(z.string().trim().min(1).max(100)).max(3).default([]),
});

export type SabiCustomQuestion = z.infer<typeof sabiCustomQuestionSchema>;

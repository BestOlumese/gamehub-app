import { z } from "zod";
import { SABI_LIFELINES, type SabiAction, type SabiRules } from "./types";

const customQuestionSchema = z.object({
  prompt: z.string().trim().min(4).max(240),
  answer: z.string().trim().min(1).max(100),
  aliases: z.array(z.string().trim().min(1).max(100)).max(8).default([]),
  distractors: z.array(z.string().trim().min(1).max(100)).max(3).default([]),
});

export const sabiRulesSchema: z.ZodType<SabiRules> = z.object({
  turnSeconds: z.number().int().min(8).max(45),
  mode: z.enum(["hot_seat", "blitz", "elimination", "chain"]),
  answerMode: z.enum(["typed", "choice", "mixed"]),
  multiTry: z.boolean(),
  autocorrect: z.enum(["forgiving", "standard", "strict"]),
  rounds: z.number().int().min(2).max(20),
  lives: z.number().int().min(1).max(5),
  difficulty: z.enum(["easy", "medium", "hard", "mixed", "escalating"]),
  niches: z.array(z.string().min(2).max(40)).min(1).max(40),
  reboundSteal: z.boolean(),
  streaks: z.boolean(),
  lifelines: z.boolean(),
  categoryPick: z.enum(["off", "self", "sabotage"]),
  finalWager: z.boolean(),
  bonusChain: z.boolean(),
  mixedFormats: z.boolean(),
  strictExam: z.boolean(),
  customQuestions: z.array(customQuestionSchema).max(30).default([]),
});

export const sabiActionSchema: z.ZodType<SabiAction> = z.discriminatedUnion("type", [
  z.object({ type: z.literal("pick_category"), niche: z.string().min(2).max(40) }),
  z.object({ type: z.literal("set_wager"), amount: z.number().int().min(0).max(1_000_000) }),
  z.object({
    type: z.literal("submit"),
    text: z.string().max(160).optional(),
    choice: z.number().int().min(0).max(5).optional(),
    leftTab: z.boolean().optional(),
    pasted: z.boolean().optional(),
  }),
  z.object({ type: z.literal("lifeline"), kind: z.enum(SABI_LIFELINES) }),
  z.object({ type: z.literal("pass") }),
  z.object({ type: z.literal("tab_forfeit") }),
  z.object({ type: z.literal("advance") }),
]);

import { z } from "zod";
import type { ScumAction, ScumRules } from "./types";

const decreeSchema = z.enum(["normal", "revolution", "eight_clear", "blitz"]);

export const scumRulesSchema: z.ZodType<ScumRules> = z.object({
  turnSeconds: z.number().int().min(8).max(60).default(15),
  matchMode: z.enum(["points", "first_to_masters"]).default("points"),
  hands: z.union([z.literal(3), z.literal(5), z.literal(7)]).default(5),
  masterTarget: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(3),
  titlePack: z.enum(["hostel", "classic", "street"]).default("hostel"),
  decks: z.union([z.literal("auto"), z.literal(1), z.literal(2)]).default("auto"),
  jokers: z.union([z.literal(0), z.literal(2)]).default(0),
  taxLevel: z.enum(["standard", "master_only", "light", "off"]).default("standard"),
  swapMode: z.enum(["interactive", "auto"]).default("interactive"),
  firstHandLead: z.enum(["three_clubs", "random"]).default("three_clubs"),
  subsequentLead: z.enum(["scum", "master"]).default("scum"),
  passMode: z.enum(["hard", "soft"]).default("hard"),
  twosBurn: z.boolean().default(true),
  revolution: z.boolean().default(false),
  fourKindBomb: z.boolean().default(false),
  eightClear: z.boolean().default(false),
  noPowerFinish: z.boolean().default(false),
  superTwo: z.boolean().default(false),
  equalRankRule: z.enum(["off", "skip", "skip_burn"]).default("off"),
  suitLock: z.boolean().default(false),
  hostelFlair: z.boolean().default(true),
  mastersDecree: z.boolean().default(false),
});

export const scumActionSchema: z.ZodType<ScumAction> = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("return_tax"),
    cards: z.array(z.string().min(2).max(12)).min(1).max(2),
    decree: decreeSchema.optional(),
  }),
  z.object({
    type: z.literal("set_decree"),
    decree: decreeSchema,
  }),
  z.object({
    type: z.literal("play"),
    cards: z.array(z.string().min(2).max(12)).min(1).max(8),
  }),
  z.object({ type: z.literal("pass") }),
  z.object({ type: z.literal("advance") }),
]);

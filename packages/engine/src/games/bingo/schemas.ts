import { z } from "zod";
import type { BingoAction, BingoRules } from "./types";

export const bingoRulesSchema: z.ZodType<BingoRules> = z.object({
  turnSeconds: z.number().int().min(10).max(60).default(20),
  gridSize: z.union([z.literal(4), z.literal(5), z.literal(6), z.literal(7)]).default(5),
  targetLines: z
    .union([
      z.literal(3),
      z.literal(4),
      z.literal(5),
      z.literal(6),
      z.literal(7),
      z.literal("full_house"),
    ])
    .default(5),
  freeCenter: z.boolean().default(false),
  diagonalRequired: z.boolean().default(false),
  prepMode: z.enum(["quick", "blank", "instant"]).default("quick"),
  prepSeconds: z.number().int().min(15).max(60).default(30),
  callMode: z.enum(["players", "random_caller"]).default("players"),
  callerSeconds: z.number().int().min(2).max(10).default(4),
  shoutMode: z.enum(["button", "auto", "reflex"]).default("button"),
  tieBreaker: z
    .enum(["lines_caller_sudden_death", "lines_shared", "sudden_death", "shout_race"])
    .default("lines_caller_sudden_death"),
  visibility: z.enum(["letters", "blind"]).default("letters"),
  doubleStrikeBonus: z.boolean().default(false),
  reverseOnDouble: z.boolean().default(false),
  matchMode: z.enum(["single", "bo3", "first_to_3", "spell_bingo"]).default("single"),
  banter: z.boolean().default(true),
});

// Client-permitted actions only. Server-driven `auto_call` and `advance` are dispatched
// exclusively via `autoAdvance`, so clients cannot forge them over WebSocket.
export const bingoActionSchema: z.ZodType<BingoAction> = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("submit_board"),
    board: z.array(z.number().int().min(0).max(49)).min(16).max(49).optional(),
  }),
  z.object({
    type: z.literal("call"),
    number: z.number().int().min(1).max(49),
  }),
  z.object({
    type: z.literal("shout_bingo"),
  }),
]) as unknown as z.ZodType<BingoAction>;

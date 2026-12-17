import { z } from "zod";
import { JACKPOT_BUILT_IN_SIGNALS, type JackpotAction, type JackpotRules } from "./types";

const builtInSignalSchema = z.enum(JACKPOT_BUILT_IN_SIGNALS);
const signalSchema = z.union([builtInSignalSchema, z.literal("custom")]);

export const jackpotRulesSchema: z.ZodType<JackpotRules> = z.object({
  turnSeconds: z.number().int().min(6).max(30).default(10),
  deck: z.enum(["whot", "classic"]).default("whot"),
  passMode: z.enum(["relay", "simultaneous", "center_swap"]).default("relay"),
  targetScore: z.union([z.literal(4), z.literal(5), z.literal(7)]).default(7),
  signalPool: z.enum(["all", "tells_banter", "tells_only"]).default("all"),
  customWord: z.boolean().default(true),
  idleFidgets: z.boolean().default(true),
  fakeSignSlot: z.boolean().default(true),
  doubleJackpot: z.boolean().default(true),
  wildWhot: z.union([z.literal(0), z.literal(1), z.literal(2)]).default(0),
  noPassBack: z.boolean().default(false),
  alternateDirection: z.boolean().default(false),
  huddleFrequency: z.enum(["caught", "every_round", "every_two", "never"]).default("caught"),
  suspectMode: z.enum(["exact_seat", "pair"]).default("exact_seat"),
  strictSignalOnly: z.boolean().default(false),
  suspectLimit: z.union([z.literal(0), z.literal(1), z.literal(2)]).default(2),
  wrongSuspectCooldown: z.union([z.literal(-1), z.literal(0), z.literal(5)]).default(5),
  correctSuspect: z.enum(["caller_plus", "caught_minus", "cut_reset"]).default("caller_plus"),
  wrongSuspect: z.enum(["caller_minus", "accused_plus", "round_lockout"]).default("caller_minus"),
  falseJackpot: z.enum(["caller_minus", "opponents_plus"]).default("caller_minus"),
  winOnJackpotOnly: z.boolean().default(false),
  selfJackpot: z.boolean().default(false),
  randomPairs: z.boolean().default(false),
  shuffleOnRematch: z.boolean().default(false),
});

export const jackpotActionSchema: z.ZodType<JackpotAction> = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("set_huddle"),
    realSign: signalSchema,
    fakeSign: builtInSignalSchema.nullable().optional(),
    customWord: z.string().trim().min(2).max(24).nullable().optional(),
  }),
  z.object({ type: z.literal("lock_huddle") }),
  z.object({ type: z.literal("pass"), card: z.string().min(1).max(32) }),
  z.object({
    type: z.literal("swap_center"),
    handCard: z.string().min(1).max(32),
    centerIndex: z.number().int().min(0).max(3),
  }),
  z.object({ type: z.literal("vote_flush") }),
  z.object({
    type: z.literal("signal"),
    signal: signalSchema,
    text: z.string().trim().min(1).max(40).optional(),
  }),
  z.object({ type: z.literal("call_jackpot"), double: z.boolean().optional() }),
  z.object({ type: z.literal("call_suspect"), targetSeat: z.number().int().min(0).max(7) }),
  z.object({ type: z.literal("advance") }),
]);

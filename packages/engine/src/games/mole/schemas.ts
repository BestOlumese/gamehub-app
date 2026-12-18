import { z } from "zod";
import type { MoleAction, MoleRules } from "./types";

const roomIdSchema = z.string().min(1).max(32);

export const moleRulesSchema: z.ZodType<MoleRules> = z.object({
  turnSeconds: z.number().int().min(10).max(120).default(30),
  map: z.enum(["compound", "hostel", "outpost", "manor"]).default("compound"),
  moveMode: z.enum(["live", "simultaneous"]).default("live"),
  moles: z.union([z.literal("auto"), z.literal(1), z.literal(2)]).default("auto"),
  tasksPerResident: z.union([z.literal(3), z.literal(4), z.literal(5), z.literal(6)]).default(4),
  taskStyle: z.enum(["puzzles", "hold", "instant"]).default("puzzles"),
  visualTasks: z.boolean().default(true),
  killCooldownSeconds: z
    .union([z.literal(12), z.literal(15), z.literal(20), z.literal(25), z.literal(30)])
    .default(20),
  sabotageCooldownSeconds: z.union([z.literal(20), z.literal(25), z.literal(30)]).default(25),
  discussSeconds: z.union([z.literal(10), z.literal(15), z.literal(25), z.literal(40)]).default(15),
  voteSeconds: z.union([z.literal(20), z.literal(30), z.literal(45)]).default(30),
  emergencyBells: z.union([z.literal(0), z.literal(1), z.literal(2)]).default(1),
  confirmEjects: z.boolean().default(true),
  anonymousVotes: z.boolean().default(false),
  chatMode: z.enum(["meeting_only", "always", "clues_only"]).default("meeting_only"),
  roleWatchman: z.boolean().default(false),
  roleAmebo: z.boolean().default(false),
  roleGuard: z.boolean().default(false),
  roleCruise: z.boolean().default(false),
});

// Client-permitted actions. `advance` stays server-only via `autoAdvance`, while `tick` is
// strictly gated against server `ctx.now >= s.phaseEndsAt` so clients can eliminate DO alarm
// jitter at 0s without ever rushing or spoofing timers.
export const moleActionSchema: z.ZodType<MoleAction> = z.discriminatedUnion("type", [
  z.object({ type: z.literal("move"), to: roomIdSchema }),
  z.object({ type: z.literal("complete_task"), taskId: z.string().min(1).max(40) }),
  z.object({ type: z.literal("kill"), target: z.number().int().min(0).max(7) }),
  z.object({ type: z.literal("vent"), to: roomIdSchema }),
  z.object({
    type: z.literal("sabotage"),
    kind: z.enum(["blackout", "crisis", "lock"]),
    room: roomIdSchema.optional(),
  }),
  z.object({ type: z.literal("fix_sabotage") }),
  z.object({ type: z.literal("report") }),
  z.object({ type: z.literal("emergency") }),
  z.object({ type: z.literal("cam_toggle") }),
  z.object({ type: z.literal("protect"), target: z.number().int().min(0).max(7) }),
  z.object({ type: z.literal("confront"), target: z.number().int().min(0).max(7) }),
  z.object({ type: z.literal("wait") }),
  z.object({ type: z.literal("ready") }),
  z.object({ type: z.literal("tick") }),
  z.object({
    type: z.literal("clue"),
    kind: z.enum([
      "saw_leave",
      "with_in",
      "sus",
      "self_report",
      "cleared",
      "saw_vent",
      "doing_task",
      "skip",
    ]),
    target: z.number().int().min(0).max(7).optional(),
    room: roomIdSchema.optional(),
  }),
  z.object({
    type: z.literal("vote"),
    target: z.union([z.number().int().min(0).max(7), z.literal("skip")]),
  }),
]) as unknown as z.ZodType<MoleAction>;

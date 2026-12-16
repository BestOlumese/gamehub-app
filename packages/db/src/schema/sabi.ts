import {
  boolean,
  doublePrecision,
  index,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

/**
 * Sabi trivia question bank (50k–100k+ rows in Neon Free ~21–42 MB).
 * Indexed by (active, niche, rand_key) and (active, rand_key) so fetching a match deck
 * runs a fast B-tree range scan (< 15 ms) without ORDER BY RANDOM().
 */
export const sabiQuestion = pgTable(
  "sabi_question",
  {
    id: text("id").primaryKey(),
    niche: text("niche").notNull(),
    kind: text("kind", { enum: ["qa", "tf", "number", "flag", "riddle", "chain"] }).notNull(),
    difficulty: smallint("difficulty").notNull(),
    prompt: text("prompt").notNull(),
    answer: text("answer").notNull(),
    aliases: text("aliases").array().notNull(),
    distractors: text("distractors").array().notNull(),
    meta: jsonb("meta"),
    explanation: text("explanation"),
    source: text("source").notNull(),
    randKey: doublePrecision("rand_key").notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("sabi_q_niche_rand_idx").on(t.active, t.niche, t.randKey),
    index("sabi_q_rand_idx").on(t.active, t.randKey),
    index("sabi_q_kind_rand_idx").on(t.active, t.kind, t.randKey),
  ],
);

/** Player reports for bad questions or missing acceptable aliases, reviewed in /admin. */
export const sabiQuestionReport = pgTable(
  "sabi_question_report",
  {
    id: text("id").primaryKey(),
    questionId: text("question_id").notNull(),
    promptSnapshot: text("prompt_snapshot").notNull(),
    reporterId: text("reporter_id").references(() => user.id, { onDelete: "set null" }),
    kind: text("kind", { enum: ["bad_question", "wrong_answer", "suggest_alias"] }).notNull(),
    suggestedAlias: text("suggested_alias"),
    note: text("note"),
    status: text("status", { enum: ["open", "approved", "dismissed"] })
      .notNull()
      .default("open"),
    reviewedBy: text("reviewed_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  },
  (t) => [index("sabi_qr_status_idx").on(t.status, t.createdAt)],
);

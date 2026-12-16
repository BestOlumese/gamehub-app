import { sabiQuestion } from "@gamehub/db";
import type { SabiQuestionItem, SabiQuestionMeta } from "@gamehub/engine";
import { verifyBody } from "@gamehub/protocol/hmac";
import { curatedBank, filterQuestions } from "@gamehub/sabi-data";
import { and, asc, eq, gte, inArray, lt, ne, notInArray } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/server/db";
import { env } from "@/server/env";

// Signed internal deck endpoint called once at Sabi match start by the Durable Object.
// Uses indexed `rand_key` range scans (< 15 ms even at 100,000+ rows in Neon Postgres Free),
// topping up automatically from the built-in curated flagship pack if DB isn't seeded yet.

const MAX_BODY = 32 * 1024;

const deckRequestSchema = z.object({
  niches: z.array(z.string().min(2).max(40)).max(40).default(["all"]),
  difficulty: z.enum(["easy", "medium", "hard", "mixed", "escalating"]).default("escalating"),
  mixedFormats: z.boolean().default(true),
  includeChains: z.boolean().default(true),
  chainsOnly: z.boolean().default(false),
  excludeIds: z.array(z.string().max(120)).max(250).default([]),
  count: z.number().int().min(10).max(140).default(100),
});

function toItem(row: typeof sabiQuestion.$inferSelect): SabiQuestionItem {
  return {
    id: row.id,
    niche: row.niche,
    kind: row.kind,
    difficulty: (row.difficulty === 1 || row.difficulty === 3 ? row.difficulty : 2) as 1 | 2 | 3,
    prompt: row.prompt,
    answer: row.answer,
    aliases: row.aliases,
    distractors: row.distractors,
    meta: (row.meta as SabiQuestionMeta | null) ?? undefined,
    explanation: row.explanation ?? undefined,
  };
}

async function queryRange(
  whereBase: ReturnType<typeof and>,
  limit: number,
): Promise<SabiQuestionItem[]> {
  const db = getDb();
  const pivot = Math.random();
  const first = await db
    .select()
    .from(sabiQuestion)
    .where(and(whereBase, gte(sabiQuestion.randKey, pivot)))
    .orderBy(asc(sabiQuestion.randKey))
    .limit(limit);
  if (first.length >= limit) return first.map(toItem);
  const rest = await db
    .select()
    .from(sabiQuestion)
    .where(and(whereBase, lt(sabiQuestion.randKey, pivot)))
    .orderBy(asc(sabiQuestion.randKey))
    .limit(limit - first.length);
  return [...first, ...rest].map(toItem);
}

export async function POST(req: Request) {
  const secret = env().INTERNAL_HMAC_SECRET;
  if (!secret) return Response.json({ error: "OFF" }, { status: 503 });
  const body = await req.text();
  if (body.length > MAX_BODY) return Response.json({ error: "TOO_BIG" }, { status: 413 });
  const signed = await verifyBody(
    secret,
    body,
    req.headers.get("x-gh-ts"),
    req.headers.get("x-gh-sig"),
  );
  if (!signed) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });

  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return Response.json({ error: "BAD_REQUEST" }, { status: 400 });
  }
  const parsed = deckRequestSchema.safeParse(json);
  if (!parsed.success) return Response.json({ error: "BAD_REQUEST" }, { status: 400 });

  const { niches, difficulty, mixedFormats, includeChains, chainsOnly, excludeIds, count } =
    parsed.data;
  const allNiches = niches.length === 0 || niches.includes("all");
  const wanted = niches.filter((n) => n !== "all" && n !== "chains");
  const excludeSet = new Set(excludeIds);

  const out: SabiQuestionItem[] = [];
  const seen = new Set<string>(excludeIds);

  try {
    // 1. Standard questions (unless chainsOnly)
    if (!chainsOnly) {
      const conds = [eq(sabiQuestion.active, true), ne(sabiQuestion.kind, "chain")];
      if (!allNiches && wanted.length > 0) conds.push(inArray(sabiQuestion.niche, wanted));
      if (!mixedFormats) conds.push(eq(sabiQuestion.kind, "qa"));
      if (difficulty === "easy") conds.push(eq(sabiQuestion.difficulty, 1));
      else if (difficulty === "medium") conds.push(eq(sabiQuestion.difficulty, 2));
      else if (difficulty === "hard") conds.push(eq(sabiQuestion.difficulty, 3));
      if (excludeIds.length > 0) conds.push(notInArray(sabiQuestion.id, excludeIds));

      const dbStd = await queryRange(and(...conds), Math.min(count, 110));
      for (const q of dbStd) {
        if (!seen.has(q.id)) {
          seen.add(q.id);
          out.push(q);
        }
      }
    }

    // 2. Chain prompts (if Chain mode or bonusChain enabled)
    if (includeChains || chainsOnly) {
      const conds = [eq(sabiQuestion.active, true), eq(sabiQuestion.kind, "chain")];
      if (!allNiches && wanted.length > 0 && !niches.includes("chains")) {
        conds.push(inArray(sabiQuestion.niche, wanted));
      }
      if (excludeIds.length > 0) conds.push(notInArray(sabiQuestion.id, excludeIds));
      const dbChains = await queryRange(and(...conds), chainsOnly ? 24 : 8);
      for (const q of dbChains) {
        if (!seen.has(q.id)) {
          seen.add(q.id);
          out.push(q);
        }
      }
    }
  } catch {
    // DB unavailable or empty: fall through to curated flagship pack below.
  }

  // Top up cleanly from built-in curated flagship pack if DB isn't seeded yet or niche had few hits.
  const stdCount = out.filter((q) => q.kind !== "chain").length;
  const chainCount = out.filter((q) => q.kind === "chain").length;
  const curated = curatedBank();

  if (!chainsOnly && stdCount < 30) {
    const fill = filterQuestions(curated, {
      niches,
      difficulty,
      mixedFormats,
      includeChains: false,
      excludeIds: excludeSet,
    });
    for (const q of fill) {
      if (out.length >= count + 20) break;
      if (!seen.has(q.id)) {
        seen.add(q.id);
        out.push(q);
      }
    }
  }
  if ((includeChains || chainsOnly) && chainCount < 6) {
    const fillChains = filterQuestions(curated, {
      niches,
      difficulty,
      mixedFormats: true,
      includeChains: true,
      chainsOnly: true,
      excludeIds: excludeSet,
    });
    for (const q of fillChains) {
      if (!seen.has(q.id)) {
        seen.add(q.id);
        out.push(q);
      }
    }
  }

  return Response.json({ questions: out });
}

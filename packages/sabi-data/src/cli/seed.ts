import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createDb, sabiQuestion } from "@gamehub/db";
import { curatedBank } from "../index.ts";
import { sabiQuestionSchema, type SabiQuestion } from "../schema.ts";

// Seeds Neon Postgres `sabi_questions` with both the built-in curated flagship pack AND any
// ingested NDJSON packs (OpenTriviaQA, OpenTDB, Wikidata — up to 50k–100k+ rows).
// Usage: DATABASE_URL=... pnpm --filter @gamehub/sabi-data seed

const INGEST_DIR = path.resolve(import.meta.dirname, "../../data/ingested");

function deterministicRandKey(id: string): number {
  const hex = crypto.createHash("sha256").update(id).digest("hex").slice(0, 12);
  return Number.parseInt(hex, 16) / 0x1000000000000;
}

function loadAllQuestions(): SabiQuestion[] {
  const byId = new Map<string, SabiQuestion>();
  for (const q of curatedBank()) byId.set(q.id, q);
  if (fs.existsSync(INGEST_DIR)) {
    for (const file of fs.readdirSync(INGEST_DIR).filter((f) => f.endsWith(".ndjson"))) {
      const lines = fs.readFileSync(path.join(INGEST_DIR, file), "utf8").split("\n");
      for (const line of lines) {
        if (!line.trim()) continue;
        const parsed = sabiQuestionSchema.safeParse(JSON.parse(line));
        if (parsed.success && !byId.has(parsed.data.id)) {
          byId.set(parsed.data.id, parsed.data);
        }
      }
    }
  }
  return [...byId.values()];
}

const REPO_ROOT = path.resolve(import.meta.dirname, "../../../..");
if (!process.env.DATABASE_URL) {
  for (const rel of ["packages/db/.env", "apps/web/.env.local", ".env"]) {
    const file = path.join(REPO_ROOT, rel);
    if (fs.existsSync(file)) {
      process.loadEnvFile(file);
      if (process.env.DATABASE_URL) break;
    }
  }
}

const dryRun = process.argv.includes("--dry-run");
const all = loadAllQuestions();

if (dryRun) {
  console.log(`Dry run: ${all.length.toLocaleString()} valid Sabi questions ready to seed.`);
  process.exit(0);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error(
    "Set DATABASE_URL (or place it in packages/db/.env or apps/web/.env.local) before running sabi-data seed.",
  );
  process.exit(1);
}

const db = createDb(url);
const BATCH = 400;
let done = 0;

for (let i = 0; i < all.length; i += BATCH) {
  const slice = all.slice(i, i + BATCH).map((q) => ({
    id: q.id,
    niche: q.niche,
    kind: q.kind,
    difficulty: q.difficulty,
    prompt: q.prompt,
    answer: q.answer,
    aliases: q.aliases,
    distractors: q.distractors,
    meta: q.meta ?? null,
    explanation: q.explanation ?? null,
    source: q.source,
    randKey: deterministicRandKey(q.id),
    active: true,
  }));
  await db.insert(sabiQuestion).values(slice).onConflictDoNothing({ target: sabiQuestion.id });
  done += slice.length;
  if (done % 4000 === 0 || done === all.length) {
    console.log(`Seeded ${done} / ${all.length} questions`);
  }
}

console.log(`Finished seeding ${all.length} Sabi questions into Postgres.`);
process.exit(0);

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { SabiNicheId } from "../niches.ts";
import type { SabiQuestion } from "../schema.ts";

// Production-grade open-license trivia ingestion pipeline for scaling Neon Postgres to 50k–100k+ Qs.
// Sources:
//   1. OpenTriviaQA (github.com/uberspot/OpenTriviaQA, CC BY-SA 4.0) — ~50,000+ community Qs
//   2. OpenTDB (opentdb.com, CC BY-SA 4.0) — ~5,300+ verified Qs (Anime, Gaming, Comics, Science...)
//   3. Wikidata SPARQL (wikidata.org, CC0 1.0 Public Domain) — tens of thousands of structured facts
//
// Usage:
//   pnpm --filter @gamehub/sabi-data ingest:opentriviaqa
//   pnpm --filter @gamehub/sabi-data ingest:opentdb
//   pnpm --filter @gamehub/sabi-data ingest:wikidata
//   pnpm --filter @gamehub/sabi-data ingest:all

const OUT_DIR = path.resolve(import.meta.dirname, "../../data/ingested");

export function decodeHtml(input: string): string {
  return input
    .replaceAll("&quot;", '"')
    .replaceAll("&#039;", "'")
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&ldquo;", '"')
    .replaceAll("&rdquo;", '"')
    .replaceAll("&rsquo;", "'")
    .replaceAll("&lsquo;", "'")
    .replaceAll("&ndash;", "-")
    .replaceAll("&mdash;", "-")
    .replaceAll("&eacute;", "e")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim();
}

export function stableId(prefix: string, prompt: string, answer: string): string {
  const hash = crypto
    .createHash("sha256")
    .update(`${prompt.toLowerCase().trim()}|${answer.toLowerCase().trim()}`)
    .digest("hex")
    .slice(0, 14);
  return `${prefix}-${hash}`;
}

export function autoAliases(answer: string): string[] {
  const out = new Set<string>();
  const clean = answer.trim();
  const noParens = clean
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (noParens && noParens !== clean) out.add(noParens);
  const noArticle = noParens.replace(/^(the|a|an)\s+/i, "").trim();
  if (noArticle && noArticle !== clean && noArticle.length >= 3) out.add(noArticle);
  return [...out];
}

/** Parses OpenTriviaQA's #Q / ^ / A / B / C / D plain-text category format. */
export function parseOpenTriviaQA(text: string, niche: SabiNicheId): SabiQuestion[] {
  const out: SabiQuestion[] = [];
  const blocks = text.split(/\r?\n(?=#Q )/);
  for (const rawBlock of blocks) {
    const lines = rawBlock
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const qLine = lines.find((l) => l.startsWith("#Q "));
    const aLine = lines.find((l) => l.startsWith("^ "));
    if (!qLine || !aLine) continue;
    const prompt = decodeHtml(qLine.slice(3));
    const answer = decodeHtml(aLine.slice(2));
    if (prompt.length < 8 || prompt.length > 300 || answer.length < 1 || answer.length > 100)
      continue;
    const choices = lines
      .filter((l) => /^[A-D] /.test(l))
      .map((l) => decodeHtml(l.slice(2)))
      .filter((c) => c.length > 0 && c.length <= 100);
    const distractors = choices.filter((c) => c.toLowerCase() !== answer.toLowerCase()).slice(0, 3);
    const isTf =
      (answer.toLowerCase() === "true" || answer.toLowerCase() === "false") &&
      distractors.length <= 1;
    if (!isTf && distractors.length < 2) continue;
    out.push({
      id: stableId("otqa", prompt, answer),
      niche,
      kind: isTf ? "tf" : "qa",
      difficulty: prompt.length > 130 ? 3 : prompt.length > 75 ? 2 : 1,
      prompt,
      answer,
      aliases: autoAliases(answer),
      distractors: isTf ? [answer.toLowerCase() === "true" ? "False" : "True"] : distractors,
      source: "opentriviaqa",
    });
  }
  return out;
}

const OPENTRIVIAQA_FILES: ReadonlyArray<readonly [file: string, niche: SabiNicheId]> = [
  ["animals", "animals"],
  ["brain-teasers", "riddles"],
  ["celebrities", "movies"],
  ["entertainment", "tv"],
  ["for-kids", "kids_easy"],
  ["general", "history"],
  ["geography", "geography"],
  ["history", "history"],
  ["hobbies", "cooking"],
  ["humanities", "literature"],
  ["literature", "literature"],
  ["movies", "movies"],
  ["music", "music"],
  ["newest", "internet"],
  ["people", "history"],
  ["rated", "science"],
  ["religion-faith", "mythology"],
  ["science-technology", "science"],
  ["sports", "football"],
  ["television", "tv"],
  ["video-games", "gaming"],
  ["world", "geography"],
];

async function ingestOpenTriviaQA(): Promise<number> {
  const all: SabiQuestion[] = [];
  const seen = new Set<string>();
  for (const [file, niche] of OPENTRIVIAQA_FILES) {
    const url = `https://raw.githubusercontent.com/uberspot/OpenTriviaQA/master/categories/${file}`;
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const parsed = parseOpenTriviaQA(await res.text(), niche);
      for (const q of parsed) {
        if (seen.has(q.id)) continue;
        seen.add(q.id);
        all.push(q);
      }
      console.log(`  opentriviaqa/${file} → +${parsed.length} (${niche})`);
    } catch (e) {
      console.warn(`  skipped opentriviaqa/${file}:`, e instanceof Error ? e.message : e);
    }
  }
  writeNdjson("opentriviaqa.ndjson", all);
  return all.length;
}

const OPENTDB_CATS: ReadonlyArray<readonly [catId: number, niche: SabiNicheId]> = [
  [9, "kids_easy"],
  [10, "literature"],
  [11, "movies"],
  [12, "music"],
  [14, "tv"],
  [15, "gaming"],
  [17, "science"],
  [18, "tech"],
  [20, "mythology"],
  [21, "olympics"],
  [22, "geography"],
  [23, "history"],
  [27, "animals"],
  [28, "cars"],
  [29, "comics"],
  [30, "tech"],
  [31, "anime"],
  [32, "tv"],
];

export type OpenTdbRow = {
  type: string;
  difficulty: string;
  question: string;
  correct_answer: string;
  incorrect_answers: string[];
};

export function mapOpenTdbRow(r: OpenTdbRow, niche: SabiNicheId): SabiQuestion | null {
  const prompt = decodeHtml(r.question);
  const answer = decodeHtml(r.correct_answer);
  if (prompt.length < 8 || prompt.length > 300 || !answer || answer.length > 100) return null;
  const distractors = r.incorrect_answers.map(decodeHtml).filter(Boolean).slice(0, 3);
  const diff: 1 | 2 | 3 = r.difficulty === "easy" ? 1 : r.difficulty === "hard" ? 3 : 2;
  return {
    id: stableId("otdb", prompt, answer),
    niche,
    kind: r.type === "boolean" ? "tf" : "qa",
    difficulty: diff,
    prompt,
    answer,
    aliases: autoAliases(answer),
    distractors,
    source: "opentdb",
  };
}

async function ingestOpenTdb(): Promise<number> {
  const all: SabiQuestion[] = [];
  const seen = new Set<string>();
  const tokRes = await fetch("https://opentdb.com/api_token.php?command=request");
  const tokJson = (await tokRes.json()) as { token?: string };
  const token = tokJson.token ?? "";

  for (const [catId, niche] of OPENTDB_CATS) {
    let added = 0;
    for (let page = 0; page < 10; page++) {
      const url = `https://opentdb.com/api.php?amount=50&category=${catId}${token ? `&token=${token}` : ""}`;
      const res = await fetch(url);
      if (!res.ok) break;
      const body = (await res.json()) as { response_code: number; results?: OpenTdbRow[] };
      if (!body.results?.length) break;
      for (const row of body.results) {
        const q = mapOpenTdbRow(row, niche);
        if (!q || seen.has(q.id)) continue;
        seen.add(q.id);
        all.push(q);
        added++;
      }
      if (body.response_code === 4 || body.results.length < 50) break;
      await new Promise((r) => setTimeout(r, 5200)); // Respect OpenTDB 5s rate limit.
    }
    console.log(`  opentdb cat=${catId} (${niche}) → +${added}`);
  }
  writeNdjson("opentdb.ndjson", all);
  return all.length;
}

type WikiRecipe = {
  name: string;
  niche: SabiNicheId;
  diff: 1 | 2 | 3;
  sparql: string;
  buildPrompt: (subj: string) => string;
};

const WIKIDATA_RECIPES: readonly WikiRecipe[] = [
  {
    name: "world-dishes",
    niche: "cooking",
    diff: 2,
    sparql: `SELECT ?sLabel ?oLabel WHERE { ?s wdt:P31/wdt:P279* wd:Q746549; wdt:P495 ?o; wikibase:sitelinks ?sl. FILTER(?sl > 12) SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } } LIMIT 4000`,
    buildPrompt: (s) =>
      `Which country is the traditional dish "${s}" most closely associated with?`,
  },
  {
    name: "film-directors",
    niche: "movies",
    diff: 2,
    sparql: `SELECT ?sLabel ?oLabel WHERE { ?s wdt:P31 wd:Q11424; wdt:P57 ?o; wikibase:sitelinks ?sl. FILTER(?sl > 35) SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } } LIMIT 6000`,
    buildPrompt: (s) => `Who directed the film "${s}"?`,
  },
  {
    name: "anime-studios",
    niche: "anime",
    diff: 2,
    sparql: `SELECT ?sLabel ?oLabel WHERE { ?s wdt:P31 wd:Q63952888; wdt:P272 ?o; wikibase:sitelinks ?sl. FILTER(?sl > 12) SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } } LIMIT 3500`,
    buildPrompt: (s) => `Which animation studio produced the anime series "${s}"?`,
  },
  {
    name: "video-game-devs",
    niche: "gaming",
    diff: 2,
    sparql: `SELECT ?sLabel ?oLabel WHERE { ?s wdt:P31 wd:Q7889; wdt:P178 ?o; wikibase:sitelinks ?sl. FILTER(?sl > 28) SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } } LIMIT 5000`,
    buildPrompt: (s) => `Which studio developed the video game "${s}"?`,
  },
  {
    name: "book-authors",
    niche: "literature",
    diff: 2,
    sparql: `SELECT ?sLabel ?oLabel WHERE { ?s wdt:P31 wd:Q7725634; wdt:P50 ?o; wikibase:sitelinks ?sl. FILTER(?sl > 30) SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } } LIMIT 6000`,
    buildPrompt: (s) => `Who authored the literary work "${s}"?`,
  },
  {
    name: "football-stadiums",
    niche: "football",
    diff: 2,
    sparql: `SELECT ?sLabel ?oLabel WHERE { ?s wdt:P31 wd:Q476028; wdt:P115 ?o; wikibase:sitelinks ?sl. FILTER(?sl > 25) SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } } LIMIT 4000`,
    buildPrompt: (s) => `What is the home stadium of football club ${s}?`,
  },
  {
    name: "world-rivers",
    niche: "geography",
    diff: 2,
    sparql: `SELECT ?sLabel ?oLabel WHERE { ?s wdt:P31 wd:Q4022; wdt:P17 ?o; wikibase:sitelinks ?sl. FILTER(?sl > 22) SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } } LIMIT 4000`,
    buildPrompt: (s) => `Through which country does the ${s} flow?`,
  },
  {
    name: "company-founders",
    niche: "business",
    diff: 2,
    sparql: `SELECT ?sLabel ?oLabel WHERE { ?s wdt:P31 wd:Q4830453; wdt:P112 ?o; wikibase:sitelinks ?sl. FILTER(?sl > 35) SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } } LIMIT 4000`,
    buildPrompt: (s) => `Who founded ${s}?`,
  },
  {
    name: "album-artists",
    niche: "music",
    diff: 2,
    sparql: `SELECT ?sLabel ?oLabel WHERE { ?s wdt:P31 wd:Q482994; wdt:P175 ?o; wikibase:sitelinks ?sl. FILTER(?sl > 25) SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } } LIMIT 6000`,
    buildPrompt: (s) => `Which artist or band released the album "${s}"?`,
  },
];

async function ingestWikidata(): Promise<number> {
  const all: SabiQuestion[] = [];
  const seen = new Set<string>();
  for (const r of WIKIDATA_RECIPES) {
    try {
      const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(r.sparql)}`;
      const res = await fetch(url, {
        headers: {
          "User-Agent": "GameHubSabiIngestor/1.0 (https://gamehub.ng; CC0 trivia builder)",
        },
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        results: { bindings: Array<{ sLabel?: { value: string }; oLabel?: { value: string } }> };
      };
      const pairs = data.results.bindings
        .map((b) => [b.sLabel?.value ?? "", b.oLabel?.value ?? ""] as const)
        .filter(
          ([s, o]) =>
            s &&
            o &&
            !/^Q\d+$/.test(s) &&
            !/^Q\d+$/.test(o) &&
            s !== o &&
            s.length <= 80 &&
            o.length <= 80,
        );
      const answerPool = [...new Set(pairs.map((p) => p[1]))];
      let added = 0;
      pairs.forEach(([subj, ans], idx) => {
        const prompt = r.buildPrompt(subj);
        const id = stableId(`wd-${r.name}`, prompt, ans);
        if (seen.has(id) || answerPool.length < 4) return;
        seen.add(id);
        const distractors: string[] = [];
        for (let k = 1; k < answerPool.length && distractors.length < 3; k++) {
          const cand = answerPool[(idx * 7 + k * 13) % answerPool.length];
          if (cand && cand !== ans && !distractors.includes(cand)) distractors.push(cand);
        }
        if (distractors.length < 3) return;
        all.push({
          id,
          niche: r.niche,
          kind: "qa",
          difficulty: r.diff,
          prompt,
          answer: ans,
          aliases: autoAliases(ans),
          distractors,
          source: "wikidata",
        });
        added++;
      });
      console.log(`  wikidata/${r.name} (${r.niche}) → +${added}`);
      await new Promise((res) => setTimeout(res, 1500));
    } catch (e) {
      console.warn(`  skipped wikidata/${r.name}:`, e instanceof Error ? e.message : e);
    }
  }
  writeNdjson("wikidata.ndjson", all);
  return all.length;
}

function writeNdjson(filename: string, items: readonly SabiQuestion[]) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const filePath = path.join(OUT_DIR, filename);
  const body = items.map((q) => JSON.stringify(q)).join("\n") + (items.length ? "\n" : "");
  fs.writeFileSync(filePath, body, "utf8");
  console.log(`Wrote ${items.length} questions → ${filePath}`);
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isMain) {
  const cmd = process.argv[2] ?? "all";
  let total = 0;
  if (cmd === "opentriviaqa" || cmd === "all") total += await ingestOpenTriviaQA();
  if (cmd === "opentdb" || cmd === "all") total += await ingestOpenTdb();
  if (cmd === "wikidata" || cmd === "all") total += await ingestWikidata();
  console.log(
    `Done. Total ingested: ${total} questions. Next: pnpm --filter @gamehub/sabi-data seed`,
  );
}

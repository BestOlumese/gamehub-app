import { CHAIN_QUESTIONS } from "./curated/chains.ts";
import { LIFESTYLE_KNOWLEDGE_QUESTIONS } from "./curated/lifestyle-knowledge.ts";
import { NAIJA_AFRICA_QUESTIONS } from "./curated/naija-africa.ts";
import { POP_CULTURE_QUESTIONS } from "./curated/pop-culture.ts";
import { SPORTS_SPECIAL_QUESTIONS } from "./curated/sports-special.ts";
import { buildWorldFactQuestions } from "./curated/world-facts.ts";
import { SABI_NICHE_IDS } from "./niches.ts";
import type { SabiQuestion } from "./schema.ts";

export { FLAG_CODES, FLAG_RECIPES, type FlagLayer } from "./flags.ts";
export {
  NAIJA_NICHE_IDS,
  nicheInfo,
  SABI_CLUSTERS,
  SABI_NICHE_IDS,
  SABI_NICHES,
  type SabiClusterId,
  type SabiNiche,
  type SabiNicheId,
} from "./niches.ts";
export {
  sabiCustomQuestionSchema,
  sabiNicheIdSchema,
  sabiQuestionKindSchema,
  sabiQuestionSchema,
  type SabiCustomQuestion,
  type SabiQuestion,
  type SabiQuestionKind,
  type SabiQuestionMeta,
} from "./schema.ts";

let cachedCurated: readonly SabiQuestion[] | null = null;

/** Built-in curated flagship bank (~800+ verified questions across all 38 niches + chains + SVG flags). */
export function curatedBank(): readonly SabiQuestion[] {
  if (!cachedCurated) {
    cachedCurated = [
      ...buildWorldFactQuestions(),
      ...NAIJA_AFRICA_QUESTIONS,
      ...POP_CULTURE_QUESTIONS,
      ...LIFESTYLE_KNOWLEDGE_QUESTIONS,
      ...SPORTS_SPECIAL_QUESTIONS,
      ...CHAIN_QUESTIONS,
    ];
  }
  return cachedCurated;
}

/** Counts per niche in the built-in curated bank. */
export function curatedNicheCounts(): Record<string, number> {
  const out: Record<string, number> = Object.fromEntries(SABI_NICHE_IDS.map((id) => [id, 0]));
  for (const q of curatedBank()) {
    out[q.niche] = (out[q.niche] ?? 0) + 1;
  }
  return out;
}

export type DeckFilter = {
  niches: readonly string[];
  difficulty: "easy" | "medium" | "hard" | "mixed" | "escalating";
  mixedFormats: boolean;
  includeChains: boolean;
  chainsOnly?: boolean;
  excludeIds?: ReadonlySet<string>;
};

/** Filters a question pool cleanly by niches, difficulty, and format toggles. */
export function filterQuestions(pool: readonly SabiQuestion[], filter: DeckFilter): SabiQuestion[] {
  const all = filter.niches.length === 0 || filter.niches.includes("all");
  const wanted = new Set(filter.niches);
  const diffNum =
    filter.difficulty === "easy"
      ? 1
      : filter.difficulty === "medium"
        ? 2
        : filter.difficulty === "hard"
          ? 3
          : null;

  const base = pool.filter((q) => {
    if (filter.excludeIds?.has(q.id)) return false;
    if (filter.chainsOnly) {
      if (q.kind !== "chain") return false;
      return all || wanted.has("chains") || wanted.has(q.niche);
    }
    if (q.kind === "chain") {
      if (!filter.includeChains) return false;
      return all || wanted.has("chains") || wanted.has(q.niche);
    }
    if (!all && !wanted.has(q.niche)) return false;
    if (!filter.mixedFormats && q.kind !== "qa") return false;
    if (diffNum !== null && q.difficulty !== diffNum) return false;
    return true;
  });

  // If strict difficulty or excludeIds starved a small niche, relax gracefully.
  if (base.length >= 12) return base;
  const relaxed = pool.filter((q) => {
    if (filter.chainsOnly) return q.kind === "chain";
    if (q.kind === "chain") return filter.includeChains;
    if (!all && !wanted.has(q.niche)) return false;
    return true;
  });
  return relaxed.length > 0
    ? relaxed
    : [...pool.filter((q) => (filter.chainsOnly ? q.kind === "chain" : q.kind !== "chain"))];
}

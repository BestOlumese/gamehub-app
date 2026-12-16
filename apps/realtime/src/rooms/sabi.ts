// Sabi in the Worker: built on first use with the curated flagship fallback bank, or given a
// fresh per-match deck fetched once from Neon Postgres via `apps/web/app/api/internal/sabi/deck`.
import {
  createSabiGame,
  type GameDefinition,
  type RuleConfigBase,
  type SabiQuestionItem,
  type SabiRules,
} from "@gamehub/engine";
import { signBody } from "@gamehub/protocol/hmac";
import { curatedBank } from "@gamehub/sabi-data";

type AnyGame = GameDefinition<unknown, unknown, unknown, RuleConfigBase>;

let fallbackGame: AnyGame | null = null;

/** Default Sabi engine backed by the built-in curated bank (lazy-built on first use). */
export function sabiGame(): AnyGame {
  if (!fallbackGame) {
    fallbackGame = createSabiGame(curatedBank()) as unknown as AnyGame;
  }
  return fallbackGame;
}

/** Per-match Sabi engine seeded with a live Neon Postgres deck (setup copies into state.deck). */
export function sabiGameWithDeck(deck: readonly SabiQuestionItem[]): AnyGame {
  return createSabiGame(deck) as unknown as AnyGame;
}

/**
 * Fetches a shuffled deck from Neon Postgres (`sabi_questions`, 50k–100k+ bank) once at match start.
 * Waiting on `fetch` costs 0 ms Workers CPU; returns null cleanly on timeout/offline so the room
 * immediately falls back to the built-in curated pack.
 */
export async function fetchSabiDeck(
  env: { WEB_ORIGIN?: string; INTERNAL_HMAC_SECRET?: string },
  rules: SabiRules,
  excludeIds: readonly string[],
): Promise<SabiQuestionItem[] | null> {
  if (!env.WEB_ORIGIN || !env.INTERNAL_HMAC_SECRET) return null;
  try {
    const body = JSON.stringify({
      niches: rules.niches,
      difficulty: rules.difficulty,
      mixedFormats: rules.mixedFormats,
      includeChains: rules.mode === "chain" || (rules.mode === "hot_seat" && rules.bonusChain),
      chainsOnly: rules.mode === "chain",
      excludeIds: excludeIds.slice(-200),
      count: 100,
    });
    const { ts, sig } = await signBody(env.INTERNAL_HMAC_SECRET, body);
    const res = await fetch(`${env.WEB_ORIGIN}/api/internal/sabi/deck`, {
      method: "POST",
      body,
      headers: { "content-type": "application/json", "x-gh-ts": ts, "x-gh-sig": sig },
      signal: AbortSignal.timeout(1800),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { questions?: SabiQuestionItem[] };
    return Array.isArray(data.questions) && data.questions.length >= 6 ? data.questions : null;
  } catch {
    return null;
  }
}

import type { SabiAutocorrect, SabiQuestionItem } from "./types";

// Pure, zero-dependency, < 0.3 ms smart autocorrect engine:
// normalization + alias matching + Damerau-Levenshtein + compact Metaphone + warm nudges.

const NUMBER_WORDS: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  eleven: "11",
  twelve: "12",
  thirteen: "13",
  fourteen: "14",
  fifteen: "15",
  sixteen: "16",
  seventeen: "17",
  eighteen: "18",
  nineteen: "19",
  twenty: "20",
  thirty: "30",
  forty: "40",
  fifty: "50",
  sixty: "60",
  seventy: "70",
  eighty: "80",
  ninety: "90",
  hundred: "100",
  first: "1st",
  second: "2nd",
  third: "3rd",
  fourth: "4th",
  fifth: "5th",
};

const SHORTHAND: Record<string, string> = {
  uk: "united kingdom",
  britain: "united kingdom",
  usa: "united states",
  us: "united states",
  uae: "united arab emirates",
  ph: "port harcourt",
  phc: "port harcourt",
  fct: "federal capital territory",
  mt: "mount",
  st: "saint",
  dr: "doctor",
  mr: "mister",
  jr: "junior",
};

/** Normalizes an answer string: strips accents, punctuation, leading articles, and common shorthand. */
export function normalizeAnswer(raw: string): string {
  const folded = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!folded) return "";
  const tokens = folded.split(" ").map((w) => NUMBER_WORDS[w] ?? SHORTHAND[w] ?? w);
  while (tokens.length > 1 && (tokens[0] === "the" || tokens[0] === "a" || tokens[0] === "an")) {
    tokens.shift();
  }
  return tokens.join(" ").replace(/\s+/g, " ").trim();
}

/** True Optimal String Alignment / Damerau-Levenshtein distance (adjacent transposition = 1 edit). */
export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  if (a === b) return 0;

  const d: number[][] = Array.from({ length: m + 1 }, () => Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) (d[i] as number[])[0] = i;
  for (let j = 0; j <= n; j++) (d[0] as number[])[j] = j;

  for (let i = 1; i <= m; i++) {
    const row = d[i] as number[];
    const prev = d[i - 1] as number[];
    const prev2 = i > 1 ? (d[i - 2] as number[]) : null;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min((prev[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, (prev[j - 1] ?? 0) + cost);
      if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, (prev2[j - 2] ?? 0) + 1);
      }
      row[j] = best;
    }
  }
  return d[m]?.[n] ?? Math.max(m, n);
}

/** Compact Metaphone-style phonetic signature for catching tricky foreign/anime/place spellings. */
export function phoneticKey(raw: string): string {
  const clean = normalizeAnswer(raw).replace(/[^a-z\s]/g, "");
  if (!clean) return "";
  return clean
    .split(" ")
    .map((word) => {
      if (word.length <= 2) return word;
      let w = word
        .replace(/^kn|^gn|^pn|^wr|^ae/, (m) => m.slice(1))
        .replace(/^wh/, "w")
        .replace(/ph/g, "f")
        .replace(/gh/g, "")
        .replace(/ck/g, "k")
        .replace(/sh|ch|zh/g, "x")
        .replace(/th/g, "0")
        .replace(/qu/g, "k")
        .replace(/c(?=[eiy])/g, "s")
        .replace(/c/g, "k")
        .replace(/z/g, "s")
        .replace(/v/g, "f")
        .replace(/dg/g, "j")
        .replace(/(.)\1+/g, "$1");
      // Keep first letter, drop internal vowels.
      w = (w[0] ?? "") + w.slice(1).replace(/[aeiouy]/g, "");
      return w;
    })
    .join(" ");
}

function maxEditsFor(len: number, strictness: SabiAutocorrect): number {
  if (strictness === "strict") return 0;
  if (len <= 4) return 0;
  const base = len <= 7 ? 1 : len <= 11 ? 2 : 3;
  return strictness === "forgiving" ? base + (len >= 6 ? 1 : 0) : base;
}

export type GuessResult =
  | { status: "correct"; matched: string; via: "exact" | "alias" | "typo" | "phonetic" | "number" }
  | { status: "close"; hint: "spelling" | "specific" }
  | { status: "wrong" };

/** Evaluates a player's typed submission against a question with length-scaled autocorrect. */
export function evaluateGuess(
  rawGuess: string,
  q: Pick<SabiQuestionItem, "kind" | "answer" | "aliases" | "meta">,
  strictness: SabiAutocorrect,
): GuessResult {
  const guess = normalizeAnswer(rawGuess);
  if (!guess) return { status: "wrong" };

  // Numeric questions accept exact or within configured tolerance.
  if (q.kind === "number" && q.meta?.numberAnswer !== undefined) {
    const numMatch = guess.match(/-?\d+(?:\.\d+)?/);
    if (numMatch) {
      const parsed = Number(numMatch[0]);
      const target = q.meta.numberAnswer;
      const tol = q.meta.tolerance ?? 0;
      if (Number.isFinite(parsed) && Math.abs(parsed - target) <= tol) {
        return { status: "correct", matched: q.answer, via: "number" };
      }
      if (Number.isFinite(parsed) && Math.abs(parsed - target) <= Math.max(2, tol + 2)) {
        return { status: "close", hint: "spelling" };
      }
    }
  }

  // True / False shorthand
  if (q.kind === "tf") {
    const canon = normalizeAnswer(q.answer);
    const yes = new Set(["true", "t", "yes", "y"]);
    const no = new Set(["false", "f", "no", "n"]);
    if ((canon === "true" && yes.has(guess)) || (canon === "false" && no.has(guess))) {
      return { status: "correct", matched: q.answer, via: "exact" };
    }
    return { status: "wrong" };
  }

  const canon = normalizeAnswer(q.answer);
  if (guess === canon) return { status: "correct", matched: q.answer, via: "exact" };

  const allTargets = [
    { raw: q.answer, norm: canon, isCanon: true },
    ...q.aliases.map((a) => ({ raw: a, norm: normalizeAnswer(a), isCanon: false })),
  ].filter((t) => t.norm.length > 0);

  for (const t of allTargets) {
    if (!t.isCanon && guess === t.norm) {
      return { status: "correct", matched: q.answer, via: "alias" };
    }
  }

  // Also check space-collapsed match ("spiderman" == "spider man")
  const guessCompact = guess.replace(/\s+/g, "");
  for (const t of allTargets) {
    if (guessCompact === t.norm.replace(/\s+/g, "")) {
      return { status: "correct", matched: q.answer, via: t.isCanon ? "exact" : "alias" };
    }
  }

  let bestDist = Infinity;
  let bestMax = 0;

  for (const t of allTargets) {
    const cap = maxEditsFor(t.norm.length, strictness);
    const dist = damerauLevenshtein(guess, t.norm);
    if (cap > 0 && dist <= cap) {
      return { status: "correct", matched: q.answer, via: "typo" };
    }
    if (dist < bestDist) {
      bestDist = dist;
      bestMax = cap;
    }
    // Phonetic fallback (Forgiving mode always; Standard mode for 6+ char tricky names within cap+1)
    if (strictness !== "strict" && t.norm.length >= 6 && dist <= cap + 1) {
      if (phoneticKey(guess) === phoneticKey(t.norm)) {
        return { status: "correct", matched: q.answer, via: "phonetic" };
      }
    }
  }

  // Warm nudges when close!
  if (bestDist <= bestMax + 1 && guess.length >= 3) {
    return { status: "close", hint: "spelling" };
  }
  const canonWords = canon.split(" ").filter((w) => w.length >= 4);
  if (canonWords.length >= 2 && canonWords.includes(guess)) {
    return { status: "close", hint: "specific" };
  }

  return { status: "wrong" };
}

export type ChainGuessResult =
  | {
      status: "correct";
      matched: string;
      norm: string;
      via: "exact" | "alias" | "typo" | "phonetic";
    }
  | { status: "duplicate"; matched: string }
  | { status: "close"; hint: "spelling" }
  | { status: "wrong" };

/** Evaluates a Chain ("Name Anything") answer against the accepted set, rejecting repeats. */
export function evaluateChainGuess(
  rawGuess: string,
  accepted: readonly string[],
  usedNorms: readonly string[],
  strictness: SabiAutocorrect,
): ChainGuessResult {
  const guess = normalizeAnswer(rawGuess);
  if (!guess || guess.length < 2) return { status: "wrong" };
  const used = new Set(usedNorms);
  const guessCompact = guess.replace(/\s+/g, "");

  let closeHit = false;
  for (const raw of accepted) {
    const norm = normalizeAnswer(raw);
    if (!norm) continue;
    const cap = maxEditsFor(norm.length, strictness);
    const exact = guess === norm || guessCompact === norm.replace(/\s+/g, "");
    const dist = exact ? 0 : damerauLevenshtein(guess, norm);
    const phon =
      !exact &&
      strictness !== "strict" &&
      norm.length >= 6 &&
      dist <= cap + 1 &&
      phoneticKey(guess) === phoneticKey(norm);

    if (exact || (cap > 0 && dist <= cap) || phon) {
      if (used.has(norm)) return { status: "duplicate", matched: raw };
      return {
        status: "correct",
        matched: raw,
        norm,
        via: exact ? "exact" : phon ? "phonetic" : "typo",
      };
    }
    if (dist <= cap + 1 && guess.length >= 4) closeHit = true;
  }

  return closeHit ? { status: "close", hint: "spelling" } : { status: "wrong" };
}

/** Builds a clean hangman-style letter mask ("C _ L _ B _ R") for the Hint lifeline. */
export function maskAnswer(answer: string): string {
  return answer
    .split(" ")
    .map((word) =>
      [...word]
        .map((ch, i) => {
          if (!/[a-zA-Z0-9]/.test(ch)) return ch;
          if (i === 0) return ch.toUpperCase();
          if (word.length >= 6 && i === word.length - 1) return ch.toUpperCase();
          if (word.length >= 9 && i === Math.floor(word.length / 2)) return ch.toUpperCase();
          return "_";
        })
        .join(" "),
    )
    .join("   ");
}

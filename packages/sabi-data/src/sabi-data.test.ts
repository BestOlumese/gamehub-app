import { describe, expect, it } from "vitest";
import { mapOpenTdbRow, parseOpenTriviaQA } from "./cli/ingest.ts";
import {
  curatedBank,
  curatedNicheCounts,
  filterQuestions,
  FLAG_RECIPES,
  SABI_NICHE_IDS,
  sabiQuestionSchema,
} from "./index.ts";

describe("@gamehub/sabi-data", () => {
  const bank = curatedBank();

  it("every curated question validates cleanly with unique IDs and prompts", () => {
    expect(bank.length).toBeGreaterThan(550);
    const ids = new Set<string>();
    for (const q of bank) {
      const res = sabiQuestionSchema.safeParse(q);
      expect(res.success, `invalid question ${q.id}`).toBe(true);
      expect(ids.has(q.id), `duplicate id ${q.id}`).toBe(false);
      ids.add(q.id);
      if (q.kind === "flag") {
        expect(
          FLAG_RECIPES[q.meta?.flagCode ?? ""],
          `missing flag ${q.meta?.flagCode}`,
        ).toBeDefined();
      }
      if (q.kind === "chain") {
        expect(q.aliases.length).toBeGreaterThanOrEqual(20);
      } else if (q.kind !== "tf") {
        expect(q.distractors.length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("covers all 38 niches (including Chain prompts)", () => {
    const counts = curatedNicheCounts();
    for (const niche of SABI_NICHE_IDS) {
      if (niche === "chains") {
        expect(bank.filter((q) => q.kind === "chain").length).toBeGreaterThanOrEqual(15);
      } else {
        expect(counts[niche] ?? 0, `empty niche ${niche}`).toBeGreaterThanOrEqual(5);
      }
    }
  });

  it("filters by single niche, All Knowledge, and chain-only mode", () => {
    const anime = filterQuestions(bank, {
      niches: ["anime"],
      difficulty: "mixed",
      mixedFormats: true,
      includeChains: false,
    });
    expect(anime.length).toBeGreaterThan(15);
    expect(anime.every((q) => q.niche === "anime")).toBe(true);

    const chains = filterQuestions(bank, {
      niches: ["all"],
      difficulty: "mixed",
      mixedFormats: true,
      includeChains: true,
      chainsOnly: true,
    });
    expect(chains.length).toBeGreaterThanOrEqual(15);
    expect(chains.every((q) => q.kind === "chain")).toBe(true);
  });

  it("parses OpenTriviaQA and OpenTDB open-licensed formats cleanly", () => {
    const sample = `#Q What is the capital of Japan?\n^ Tokyo\nA Kyoto\nB Tokyo\nC Osaka\nD Sapporo\n\n#Q Water boils at 100 degrees Celsius.\n^ True\nA True\nB False\n`;
    const parsed = parseOpenTriviaQA(sample, "geography");
    expect(parsed).toHaveLength(2);
    expect(parsed[0]?.answer).toBe("Tokyo");
    expect(parsed[0]?.distractors).toEqual(["Kyoto", "Osaka", "Sapporo"]);
    expect(parsed[1]?.kind).toBe("tf");

    const tdb = mapOpenTdbRow(
      {
        type: "multiple",
        difficulty: "medium",
        question: "Who created &quot;One Piece&quot;?",
        correct_answer: "Eiichiro Oda",
        incorrect_answers: ["Masashi Kishimoto", "Tite Kubo", "Akira Toriyama"],
      },
      "anime",
    );
    expect(tdb?.prompt).toBe('Who created "One Piece"?');
    expect(tdb?.difficulty).toBe(2);
    expect(tdb?.distractors).toHaveLength(3);
  });
});

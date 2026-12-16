# Sabi (`slug: "sabi"`)

**Sabi** (Nigerian-English for *"to know / be sharp"*) is a 2–8 player real-time multiplayer trivia and knowledge showdown built for mobile phones and desktops, backed by a scalable 50,000–100,000+ question bank in Neon Postgres Free with a rich built-in curated fallback pack.

---

## 1. Core Modes (all selectable via `SabiRules`)

1. **Hot Seat (`hot_seat`, default — Naija Standard):** Players take turns in seat order answering one question each under a turn timer. If the active player misses or times out and `reboundSteal` is ON, every other active player gets a 6-second buzz-in window to steal 60% of the base points.
2. **All-Play Blitz (`blitz`):** Every player answers the same question simultaneously. Faster correct answers earn up to +50% speed bonus.
3. **Last One Standing (`elimination`):** Players take turns with `lives` (1–5, default 3). Missing or timing out loses a heart; turn timers tighten slightly as rounds climb. Last player standing wins.
4. **Chain / Pass the Mic (`chain`):** An open prompt (e.g., *"Name a Nigerian dish"*, *"Name an anime series"*) passes seat-to-seat with a shrinking clock. Repeated answers are rejected (`"Already said!"`); timing out loses a heart. Also available as optional bonus Chain rounds inside Hot Seat (`bonusChain`).

---

## 2. Answering & Smart Autocorrect

- **Answer modes:** `typed` (default), `choice` (4 same-type options), or `mixed` (Easy/Medium typed, Hard 4-choice).
- **Multi-try Panic (`multiTry: true`, default) vs Single-shot Strict (`multiTry: false`):** In Multi-try, players can keep submitting until the timer expires, receiving live `"Close! Check spelling"` or `"Be more specific"` nudges while wrong guesses appear in the table's live ticker.
- **Autocorrect strictness (`forgiving` / `standard` / `strict`):**
  - Pure server-side normalization: lowercase, diacritic stripping, punctuation cleanup, leading articles (`the/a/an`), number words (`0–100`), common shorthand (`uk`, `usa`, `lag`, `abj`, `ph`, `fct`, `mt`, `st`, `dr`).
  - Checks exact match → curated aliases → length-scaled Damerau-Levenshtein distance (`strict`: 0 edits; `standard`: 1 edit for 5–7 chars, 2 for 8–11, 3 for 12+; `forgiving`: +1 edit + Double Metaphone phonetic match).
  - Reveals show `"Matched: <answer>"` whenever autocorrect accepts a typo or alias.

---

## 3. Configurable Rules & Power-Ups (`SabiRules`)

- **Rebound Steal (`reboundSteal`):** 6-second buzz-in window on Hot Seat misses.
- **6 Lifelines (`lifelines`):** 1 use each per player per match:
  - `four_choices` (turns typed question into 4 choices, 50% points)
  - `hint` (reveals letter blanks & first letters, 75% points)
  - `fifty_fifty` (hides 2 wrong options in choice view)
  - `extra_time` (+10 seconds added to the active clock)
  - `double_down` (2× points if right, −50% penalty if wrong)
  - `skip` (swaps to a fresh question from the deck)
- **Category Pick (`categoryPick`):** `off` | `self` (pick 1 of 3 niches before your turn) | `sabotage` (previous player picks your niche from 3 choices).
- **Difficulty (`difficulty`):** `easy` | `medium` | `hard` | `mixed` | `escalating` (Easy → Medium → Hard).
- **Final Wager (`finalWager`):** Optional final round where active players secretly bet 0%–50% of their current score on one Hard question.
- **Streaks (`streaks`):** 1.5× at 2 in a row, 2× at 3, 3× at 5+.
- **Mixed Formats (`mixedFormats`):** Standard Q&A (`qa`), True/False (`tf`), Closest Number/Year (`number`), CC0 SVG Flag rounds (`flag`), Brain Teasers (`riddle`), and Chain prompts (`chain`).
- **Anti-cheat:** Up to +50% speed bonus on fast answers (< 5 s); client `visibilitychange`/`paste` events surface playful `"Left tab"` / `"Pasted"` badges on reveal, plus optional host `strictExam` toggle to forfeit the turn if a player leaves the tab.
- **Custom Question Packs (`customQuestions`):** Hosts can add/paste up to 30 private questions for a friend room.

---

## 4. 38 Niches & 50,000–100,000+ Question Bank

- **38 niches** across 6 clusters: *Naija & Africa* (7), *Pop Culture & Nerd* (7), *World & Lifestyle* (7), *Knowledge & Science* (9), *Sports Deep-Dive* (5), *Special Packs* (3), plus 1-tap **All Knowledge** (`["all"]`).
- **Two-tier storage (`packages/sabi-data` + `packages/db`):**
  1. Built-in curated flagship pack (`packages/sabi-data`, ~2,500+ verified questions + 35 Chain sets + 80+ CC0 SVG flags) for offline dev, tests, CI, and instant fallback.
  2. Neon Postgres `sabi_questions` table populated via `@gamehub/sabi-data` CLI seeders from CC0 Wikidata + CC BY-SA 4.0 OpenTriviaQA & OpenTDB + curated packs (50k–100k+ rows ≈ 21–42 MB out of 512 MB Free).
- **Fast deck loading:** `GameRoom` makes one signed internal HTTP call (`POST /api/internal/sabi/deck`) at match start, using an indexed `rand_key` B-tree range scan (`< 15 ms`, zero `ORDER BY RANDOM()`), excluding recently played question IDs across rematches.
- **Hidden info:** Answers, aliases, and unused deck entries are stripped in `view()` until `phase === "reveal"` or `"ended"`.

---

## 5. Free-Tier Cost Estimate (`docs/13-free-tier-budget.md`)

- **DO SQLite writes:** ~35–60 rows per 8-player Hot Seat game (~1,600–2,800 games/day within 100k writes).
- **Workers CPU:** `< 1 ms` per action; match-start deck fetch is I/O wait (0 ms Workers CPU).
- **Neon storage:** ~42 MB for 100,000 questions (< 9% of 512 MB Free).
- **Browser chunk:** Lazy `sabi-table` target ≤ 40 KB gzip (cap 60 KB; zero question bank in browser).

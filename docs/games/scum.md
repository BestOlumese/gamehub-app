# Master & Scum (President) — Game Spec

**Slug:** `scum` · **Display Name:** Master & Scum · **Players:** 3–8 · **Free-tier writes:** ~85–135 rows/match (0 writes for Hostel Banter)

---

## 1. Overview

**Master & Scum** (also played globally as *President*, *Scum*, or *Daifugō*) is a fast-paced multi-hand shedding card game where players race to empty their hands. Your finishing order sets your social rank for the next hand — the **Master** collects tax cards from the **Scum** (and can optionally issue a **Master's Decree**), while the **Scum** leads the next hand fighting to dethrone the Master.

## 2. Decks & Card Ranking

- **Deck scaling (`decks: "auto" | 1 | 2`):** `"auto"` uses **1 standard 52-card deck** for 3–5 players and **2 decks (104 cards)** for 6–8 players.
- **Jokers (`jokers: 0 | 2`):** Optional 2 Jokers (`joker-0`, `joker-1`). Jokers hold the supreme rank (`16`), beating even 2s (and beating 3s during Revolution).
- **Normal Rank Order (low → high):** `3, 4, 5, 6, 7, 8, 9, 10, J, Q, K, A, 2, Joker`.
- **Revolution Rank Order (low → high):** `2, A, K, Q, J, 10, 9, 8, 7, 6, 5, 4, 3, Joker`.
- **Dealing:** All cards are dealt clockwise one at a time (1-card difference between hands is normal when `deckSize % players !== 0`).

## 3. Ranks, Title Packs & Tax Swaps

| Seat Tier | Naija Hostel (`hostel`) | Classic (`classic`) | Naija Street (`street`) |
|---|---|---|---|
| 1st out | Master | President | Oga Patapata |
| 2nd out (4+p) | Chief | Vice President | Chief |
| Middle | Citizen | Citizen | Hustler |
| 2nd-to-last (4+p) | Vice Scum | Vice Scum | Small Boy |
| Last holding cards | Scum | Scum | Scum |

### Tax Swap (`taxLevel`, `swapMode`)
Between hands (`phase === "swap"`, 15 s clock in `interactive` mode, or instant in `auto` mode):
- **`standard` (default):** Scum's highest **2** cards automatically move to Master (server-enforced); Master chooses any **2** cards to return (lowest auto-picked on timeout). In 5–8p rooms, Vice Scum also auto-gives their highest **1** card to Chief, who returns any **1** card.
- **`master_only`:** Only Master ↔ Scum swap 2 cards.
- **`light`:** 1 card swapped (Master ↔ Scum, plus Chief ↔ Vice Scum in 5+p).
- **`off`:** No tax swaps.

### Master's Decree (`mastersDecree`)
When enabled, during the Swap stage before Hand 2+, the reigning Master may also choose one active table law for that hand:
- `normal` — Standard room rules
- `revolution` — Hand starts in Revolution (3s highest, 2s lowest)
- `eight_clear` — 8s immediately burn the pile this hand
- `blitz` — 10 s turn clock for this hand

## 4. Playing Tricks & House Rules

- **Hand 1 opener:** Holder of `3♣` leads and must include `3♣` (`firstHandLead: "three_clubs"`), or random starter (`"random"`).
- **Hand 2+ opener:** `Scum` leads (`subsequentLead: "scum"`, default) or `Master` leads (`"master"`).
- **Following:** Play the exact same card count (`1..8` matching ranks) at a higher rank than the active pile, or **Pass**.
- **Pass mode (`passMode`):** `"hard"` locks a passed player out until the pile clears; `"soft"` allows re-entering later in the same trick.
- **Clearing / Burning:** When everyone else passes or a burn play occurs, the pile clears and the last player to play leads next (if they already emptied their hand, the next active player clockwise leads).

### Configurable House Rules (`ScumRules`)
1. **`twosBurn` (default ON):** Playing the top natural rank (`2` normally, `3` in Revolution) — or Jokers — immediately burns the pile and gives you the lead.
2. **`revolution` (default OFF in Naija Standard, ON in Hostel Chaos / Daifugō Pro):** Playing 4+ of a kind toggles Revolution (inverting natural rank order; another 4+ of a kind flips back).
3. **`fourKindBomb`:** Playing 4+ of a kind beats any active pile (even singles/pairs/triples of 2s, unless beaten by a stronger 4+ bomb) and immediately burns the pile.
4. **`eightClear`:** Playing any `8` (matching pile count, or leading) immediately burns the pile and gives you the lead.
5. **`noPowerFinish`:** Emptying your hand on a power/burn card (top natural rank `2`/`3`, `Joker`, or `8` when 8-Clear is active) is a **Power Foul** — you drop straight to **Scum** (`0` hand points)!
6. **`superTwo`:** A single top natural card (`2`, or `3` in Revolution) beats and clears singles, pairs, OR triples.
7. **`equalRankRule` (`"off" | "skip" | "skip_burn"`):** Matching the exact rank & count on top skips the next active player; in `"skip_burn"`, accumulating 4 cards of that rank consecutively on the pile burns immediately!
8. **`suitLock`:** Two consecutive plays sharing the exact same sorted suit multiset lock the trick to those suit(s) until the pile clears.

## 5. Scoring & Match End

- **`matchMode: "points"` (default, `hands: 3 | 5 | 7`, default 5):**
  - 1st place earns `players` pts, 2nd earns `players - 1`, …, Scum earns `1` pt (`0` pts if dropped by Power Foul).
  - **Throne Streak:** Holding 1st place in consecutive hands awards `+1` bonus point!
  - Highest cumulative score after `hands` wins (ties broken by Master wins, then fewer Scum finishes).
- **`matchMode: "first_to_masters"`:** First player to finish 1st `masterTarget` times (default 3) wins immediately (capped at `players * 4` hands for safety).

## 6. Hidden Information & Zero-Write Banter

- `view(state, viewer)` sends **ONLY** `myHand` (and pending swap cards strictly for the seats participating in that swap) to each seat. Opponents' cards are stripped to integer counts (`handCounts`). Spectators receive `myHand: []` and no private swap cards.
- Curated **Hostel Banter** quick-pills (`banter` WS message) broadcast directly from the Durable Object in memory with **0 SQLite writes** and a 1.5 s per-seat cooldown.

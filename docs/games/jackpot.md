# Jackpot

**Slug:** `jackpot` · **Players:** `4`, `6`, or `8` (2, 3, or 4 pairs; partners sit directly opposite each other) · **Tone:** Warm Terracotta / Lounge Copper (`#9E4B18` / `--g-soft: #FDF0E7`)

Nigerian boarding-school and parlor partnership card game brought online without cameras: gather 4 matching cards, sneak a pre-agreed secret signal past your rivals, and have your partner shout **"Jackpot!"** before an opponent catches you and shouts **"Suspect!"**.

---

## 1. Teams & Seating

- Partners sit opposite each other around the table: `partnerOf(seat, players) = (seat + players / 2) % players`.
  - 4 players: Pair A `(0, 2)`, Pair B `(1, 3)`
  - 6 players: Pair A `(0, 3)`, Pair B `(1, 4)`, Pair C `(2, 5)`
  - 8 players: Pair A `(0, 4)`, Pair B `(1, 5)`, Pair C `(2, 6)`, Pair D `(3, 7)`
- **Partner selection:** In the lobby, seats display `Pair A / B / C / D` badges. Any player may tap an empty seat to sit opposite a friend, hosts may swap any two seats (`swap_seat`) or click **Shuffle seats**, and Room Rules include **Random pairs on start** and **Shuffle pairs on rematch**.

---

## 2. Decks & Sets

- **Whot Shapes (default):** Uses GameHub's 5 iconic Whot shapes (`circle`, `triangle`, `cross`, `square`, `star`). For 6 and 8 players, extra copies per shape are dealt so every seat has enough matching cards and rivals can contest the same shapes.
- **Classic Playing Cards (toggle):** Uses standard 52-card ranks (`A`, `K`, `Q`, `J`, `10`, `9`, `8`, `7`) — 4 suits per rank.
- **Optional Wild Whot (20) cards (`wildWhot: 0 | 1 | 2`):** Wild cards count toward any shape/rank to complete a 4-of-a-kind.

---

## 3. Card Flow Modes (`passMode`)

1. **`relay` (Naija Standard — 5-Card Clockwise Relay):** One starter gets 5 cards, everyone else gets 4. The holder passes 1 unwanted card around the table to the next seat, who now holds 5 and passes 1 along. Anti-stall clock auto-passes if someone stalls.
2. **`simultaneous` (1-2-3 Pass):** Everyone holds 4 cards and secretly picks 1 card to pass. Once all seats choose (or the timer expires), all cards slide simultaneously.
3. **`center_swap` (Center 4 Face-Up Pool):** Everyone holds 4 cards with 4 face-up cards in the center. On your turn, swap 1 hand card with 1 center card, or vote **Flush** to replace the center 4 from the stock.

---

## 4. Private Partner Huddle & Secret Signals

- Before Round 1 (12 s) and whenever triggered by `huddleFrequency` (`caught` default, `every_round`, `every_two`, or `never`), each pair enters a **server-isolated Private Huddle**.
- Partners pick a **Real Sign** (and optionally a **Fake/Bait Sign** when `fakeSignSlot` is enabled) from **15 curated built-in signs across 3 categories** (or an optional profanity-checked custom code word in human rooms):
  - **Avatar Micro-Tells (7):** `wink`, `double_blink`, `scratch_ear`, `adjust_glasses`, `sip_drink`, `cough`, `nod_twice`
  - **Naija Banter Code Words (5):** `banter_abeg` (*"Abeg pass"*), `banter_omo` (*"Omo!"*), `banter_sharp` (*"Sharp!"*), `banter_wahala` (*"No wahala"*), `banter_wait` (*"Wait first"*)
  - **Card Fidgets (3):** `fan_hand`, `tap_table`, `double_tap_card`
- Any player may trigger any tell, banter line, or card fidget at any time (real or bluff) with a 1.2 s cooldown. Live tells are broadcast over WebSockets in memory with **0 SQLite writes** and observed publicly by bots.

---

## 5. Calling "Jackpot!" & "Suspect!"

- **Any active player** may call `Jackpot!`, `Double Jackpot!`, or `Suspect!` at any time during `play` phase — regardless of whose passing turn it is.
- **Jackpot!:** Checks your **partner's** hand (or your own if optional casual `selfJackpot` is enabled).
  - Valid → Team gains `+1` letter toward `J-A-C-K-P-O-T` (or target 4/5/7).
  - **Double Jackpot (+2):** When enabled and *both* partners hold 4-of-a-kind simultaneously, scores `+2` letters!
  - **False Jackpot:** Configurable (`caller_minus` default −1 min 0, or `opponents_plus` +1 to rivals).
- **Suspect!:**
  - `suspectMode`: `exact_seat` (default: must point at the specific opponent holding 4-of-a-kind) or `pair` (either partner on that duo).
  - Optional `strictSignalOnly`: only catches if the suspected player holds 4-of-a-kind **and** triggered a tell this round.
  - Configurable `suspectLimit` (`1`, `2`, or `unlimited` per team per round) and `wrongSuspectCooldown` (`0`, `5`, or `round`).
  - Configurable outcomes for `correctSuspect` (`caller_plus` default, `caught_minus`, `cut_reset`) and `wrongSuspect` (`caller_minus` default, `accused_plus`, `round_lockout`).
  - Optional `winOnJackpotOnly`: the final winning letter must come from a real `Jackpot!` (not a `Suspect!` penalty).

---

## 6. Hidden Information & Free-Tier Budget

- **Hidden information:** `view(state, viewer)` sends each player *only* their own hand and *only* their own team's agreed sign(s). Spectators receive no hands and no team signs.
- **Non-cheating bots:** Bots read only their own seat's hand, their team's sign, and the public `recentTells` / `observedSignals` history — never opponents' or partner's hidden cards.
- **Free-tier writes (`docs/13-free-tier-budget.md`):** Tells/banter/fidgets cost **0 SQLite writes** (in-memory broadcast + bot hook). A full 4-player 7-letter match costs **~70–115 SQLite writes** (~900–1,400 matches/day within Cloudflare's 100k/day free limit).

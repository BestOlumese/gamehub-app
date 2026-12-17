# Bingo (1-to-25 Paper Bingo)

Classic Nigerian schoolyard pen-and-paper Bingo for **2–8 players** (solo vs bots supported). Each player secretly arranges the numbers `1..25` on a `5×5` grid, takes turns calling numbers, strikes completed straight lines to cross off **B-I-N-G-O**, and shouts **BINGO!** first.

## Core Rules (Naija Standard)

- **Grid & numbers:** `5×5` (`1–25`, each used once). Also supports `4×4` (`1–16`), `6×6` (`1–36`), and `7×7` (`1–49`).
- **Quick Prep (`30 s`):** Players begin with a valid shuffled grid and may **Shuffle**, **Tap-to-Swap** two boxes, or **Clear & Write `1→N²`** locally (0 WebSocket writes) before pressing **Lock sheet — Ready!** (`submit_board`). Timeout locks the valid initial sheet automatically without counting as an away timeout.
- **Calling turns (`20 s`):** Players take turns calling any uncalled number. Optional **Random Caller** mode draws numbers on an automated bell timer (`2–10 s`).
- **Auto-strike & lines:** Every called number immediately crosses off every sheet. Each full horizontal row, vertical column, or main diagonal completes a line and strikes one letter of **B-I-N-G-O**. Intersections can complete 2+ lines on a single call (**Double Strike**).
- **SHOUT BINGO! (`shoutMode: "button"`):** Reaching 5 completed lines triggers a 5-second **SHOUT BINGO!** window with automatic claim on timeout so laggy mobile connections never lose a valid win. Hosts can switch to **Instant Auto** or **Reflex Shout Race**.
- **Tiebreaker (`lines_caller_sudden_death`):**
  1. Most completed lines wins (e.g. a double-strike jump from `4 → 6` beats `4 → 5`).
  2. In player-call mode, if still tied and one leader called the winning number, the caller wins (*"Na my number!"*).
  3. Otherwise, tied contenders enter **Sudden Death** until one pulls strictly ahead in lines (or split if all boxes are called).
- **Show Papers! Reveal:** At round end, every player's exercise-book sheet flips open so the table can audit the winning lines and see who was 1 box away.

## Optional House Rules & Presets

- **Presets:**
  - `bingoNaija` (**Naija Standard**): `5×5`, 5 lines, 30 s Quick Prep, players call (20 s), `SHOUT BINGO!` button, live `B-I-N-G-O` letters, Lines → Caller → Sudden Death, Single Round.
  - `bingoQuick` (**Quick 4×4 Blitz**): `4×4` (`1–16`), 4 lines, Instant Auto-Deal, 12 s calls, Instant Auto-Win.
  - `bingoChaos` (**Classroom Chaos**): `5×5`, Free Center `★`, Double Strike = Call Again!, Reverse on Double, Blind Sheets (`? ? ? ? ?`), Best of 3.
  - `bingoMarathon` (**Big Book 6×6**): `6×6` (`1–36`), 5 lines + Diagonal Required, 40 s prep, Best of 3.
- **Additional toggles:** Target `3 / 4 / 5 / 6 / 7` lines or **Full House (Blackout)**, Match length (`Single`, `Best of 3`, `First to 3`, `5-win Spell B-I-N-G-O`), Blind mode, Schoolyard banter callouts (zero DO writes).

## Security & Hidden Information

- Every player's `boards[seat]` lives strictly on the Durable Object. During `prep`, `play`, and `shout`, `view(state, viewer)` returns only `viewer`'s own board (`null` for spectators).
- Client `bingoActionSchema` permits only `submit_board`, `call`, and `shout_bingo`; `auto_call` and `advance` are server-only via `autoAdvance`.
- Bots (`easy`, `medium`, `hard`) inspect only their own grid and public `called` numbers (verified by scrambled-opponent unit tests).

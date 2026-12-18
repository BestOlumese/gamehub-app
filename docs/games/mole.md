# The Mole

Original **4–8 player** real-time room-to-room social deduction game (solo vs smart bots supported) inspired by classic whodunit party games, crafted for mobile and desktop browsers with zero third-party names, sprites, or trade dress.

## Core Rules (Naija Standard)

- **Map (`4 selectable 2.5D studio floorplans`):**
  1. **Lagos Compound** (`compound`, default): Courtyard, Gen House, Security Gate, Kitchen, Parlour, BQ Quarters, Water Tank, Rooftop, and Store.
  2. **Campus Hostel** (`hostel`): Quad, Generator Bay, Porter's Lodge, Cafeteria, Study Hall, Common Room, Laundry, Library, and Store.
  3. **Outpost 9** (`outpost`): Hub, Reactor Core, Comms, Mess Hall, Medbay, Engineering, Airlock, Lab, and Cargo.
  4. **Grand Manor** (`manor`): Grand Hall, Cellar, Study, Kitchen, Dining, Gallery, Conservatory, Library, and Attic.
- **Movement (`live` default / `simultaneous` optional):**
  - **Live Tap-to-Walk (`moveMode: "live"`):** Tap any connected green room on the 2.5D floorplan to glide there smoothly (`1.5 s` step cooldown).
  - **Simultaneous 10 s Rounds (`moveMode: "simultaneous"`):** Everyone locks one action within `10 s`, resolving together in deterministic priority order (`Guard Shield → Moves/Shortcuts → Tasks/Fixes → Knock Outs/Confronts → Sabotages`).
- **Hidden Roles:**
  - **Residents** (majority): Complete compound tasks (5 interactive 3-second micro-puzzles: NEPA Fuse Box, Coloured Wires, Generator Fuel Gauge, Estate Gate Pass Swipe, Sticky-Note Keypad — plus a **Visual Task** that shows `★ CLEAR!` proof to witnesses in the same room) or vote out every Mole.
  - **The Mole** (`1` in 4–6p, `2` in 7–8p by default): Knock out Residents in the same room (respecting cooldown), slip between paired rooms via **Hidden Shortcuts**, and trigger **3 Sabotages**:
    - **NEPA Blackout** (dims Fog of War & disables CCTV until fixed in the Power room).
    - **30 s Critical Crisis** (must be fixed at both crisis rooms before the countdown expires, or Moles win).
    - **10 s Door Lock** (seals a room's doorways for alive players; ghosts glide freely).
  - **Optional Special Roles:**
    - **Watchman (Sheriff):** Once per match, confront a suspect in your room — catches a Mole immediately, or eliminates you if they were innocent.
    - **Amebo (Detective):** Sees fresh 8-second footprints showing who entered or left your room.
    - **Guard (Doctor):** Shields 1 player in your room per round to block the next knock-out.
    - **Cruise (Jester):** Wildcard solo role — wins immediately if voted out in a meeting.
- **Security CCTV:** Standing in the map's CCTV room lets alive players toggle live feeds of 3 hallway rooms (blocked during Blackout; lights up a red `CAM` badge so Moles know someone is watching).
- **Meetings & Voting:**
  - Triggered by reporting a knocked-out body (`report`) or ringing the compound **Emergency Bell** (`emergency`, default 1 per player).
  - **Early Ready & Zero-Jitter Timers:** Players can tap **Got it — Enter Compound** (`role_reveal`) or **Ready to Vote** (`meeting_discuss`) to advance immediately once all alive humans agree (bots echo ready via `botReply` at 0 extra writes). `autoAdvance` pins Durable Object alarms to exact `phaseEndsAt` timestamps so mid-discussion clues never reset the clock, and a server-clock-validated `tick` closes expired timers instantaneously without waiting on DO alarm jitter.
  - **Communication (`chatMode: "meeting_only"`):** Server enforces silence for alive players during roam; meeting chat opens automatically during Discussion & Voting; knocked-out players receive private **Ghost-only chat** that never reaches alive players or spectators.
  - Built-in **2-Tap Quick-Clue Builder** + automatic **bot witness/alibi clues** (`botReply`, 0 extra writes).
  - **Two-Step Confirm Voting:** Tap a suspect (or Skip Vote), then tap Confirm. Supports `confirmEjects` and `anonymousVotes`.
- **End-of-Match Case File:** Reveals every player's true role, awards (*Mastermind*, *Task Machine*, *Clutch Fixer*, *Sharp Eye*), and a full chronological **Case File Replay** of every knock-out, Guard block, shortcut, sabotage, and vote.

## Presets

- `moleNaija` (**Naija Standard**): Lagos Compound, Live tap-to-walk, 4 puzzle tasks, 20 s KO cooldown, Visual Tasks ON, Confirm Ejects ON, Visible Votes, Meeting-only chat.
- `moleChaos` (**Hostel Chaos**): Campus Hostel, 15 s KO cooldown, Confirm Ejects OFF, Anonymous Votes ON, all 4 Special Roles ON.
- `moleQuick` (**Quick Outpost**): Outpost 9, 3 instant 1-tap tasks, 12 s KO cooldown, brisk 10 s discuss / 20 s vote.
- `moleDetective` (**Manor Detective**): Grand Manor, Simultaneous 10 s rounds, 5 tasks, Watchman + Amebo enabled, longer 25 s discuss / 45 s vote.

## Security & Hidden Information

- Server computes strict Fog of War inside `view(state, viewer)`: alive players only see occupants and bodies inside their current room (plus 3 CCTV rooms when on Cams; during Blackout non-Moles see only their own room without CCTV or footprints).
- `myRole` and `fellowMoles` are sent strictly to the owning player; spectators receive `myRole: null`, empty `visibleOccupants`, and empty `caseFile` until `phase === "ended"`.
- Alive players attempting to send room chat or emotes during roam receive `{ t: "chat_error", code: "OFF" }` with 0 SQLite writes; ghost chat is broadcast strictly to non-alive seated players.

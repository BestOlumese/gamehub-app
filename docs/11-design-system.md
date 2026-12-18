# 11 — Design system

**Direction:** light, clean, confident. One strong brand colour, warm neutrals, game pieces carry the colour. Not flashy, not bland, nothing that looks like a default template or AI-generated landing page.

## Principles

1. **Paper, ink, one green.** Warm off-white surfaces, near-black text, deep green for brand and primary actions. Everything else stays quiet so the game pieces pop.
2. **The board is the hero.** Chrome around games is minimal; boards and cards get the colour and motion.
3. **Thumb-first.** All primary actions reachable in the bottom 40 % of the screen on phones. Touch targets ≥ 44 px.
4. **Readable at a glance.** Your turn, the timer and the call card must be readable in under a second.
5. **Plain words.** "Your turn", "Go market", "Pick 2". No marketing fluff, no "Unleash", no "Elevate".

## Colour tokens

| Token | Hex | Use |
|---|---|---|
| `--paper` | `#FAF8F4` | App background |
| `--surface` | `#FFFFFF` | Cards, sheets |
| `--surface-2` | `#F2EFE8` | Inputs, subtle panels |
| `--line` | `#E4DFD4` | Borders, dividers |
| `--ink` | `#1A1C20` | Primary text |
| `--ink-2` | `#55595F` | Secondary text |
| `--ink-3` | `#8A8E94` | Placeholder, disabled (not for body text) |
| `--brand` | `#0E7A4E` | Primary buttons, links, focus ring |
| `--brand-strong` | `#0A5E3C` | Pressed/hover |
| `--brand-soft` | `#E3F2EA` | Selected states, badges |
| `--accent` | `#E6A23C` | Your turn, highlights, wins |
| `--accent-soft` | `#FCF1DD` | Turn banner background |
| `--danger` | `#E05A47` | Penalties, errors |
| `--danger-soft` | `#FBE7E3` | Error backgrounds |
| `--danger-strong` | `#B3392A` | Error text on white/paper (5.6:1). `--danger` is fill-only, with `--ink` text |
| `--info` | `#2F6FD6` | Info only (rare) |

Contrast: `--ink` on `--paper` ≈ 16:1; white on `--brand` ≥ 5:1. Use `--accent` only as a fill/border with `--ink` text on it, never as text on white.

### Game piece colours
| Piece | Colours |
|---|---|
| Ludo red / green / yellow / blue | `#D9473A` / `#1F9D5B` / `#E8B021` / `#2F6FD6` |
| Snakes tokens (8) | the four above + `#8E5BD9` purple, `#E07A2E` orange, `#1AA3A3` teal, `#C2417E` pink — each token also shows the player's initial |
| Whot cards | Classic look: white card, deep maroon `#7A1F2B` shapes and numbers, Whot card with maroon back |
| Board surface | `#FFFDF8` with `--line` grid |

Colour is never the only signal: Ludo yards are labelled, tokens carry initials, Whot shapes are shapes.

## Typography

- UI/body: **Manrope** (variable, 400–800).
- Display (logo, big numbers, game titles): **Bricolage Grotesque** (variable, 600–800).
- Both self-hosted via `next/font/local` (`apps/web/app/fonts/`, Latin subset, variable woff2, SIL OFL licences beside them), so a build never downloads from Google Fonts (a CI build failed on that download in Oct 2026).
- Scale (px): 12 · 14 · 16 (body) · 18 · 22 · 28 · 36 · 48. Line height 1.5 body, 1.15 display.
- Numbers in timers/scores: `font-variant-numeric: tabular-nums`.

## Space, shape, depth

- 4 px base grid: 4, 8, 12, 16, 24, 32, 48.
- Radius: 10 px controls, 16 px cards/sheets, 999 px pills. Playing cards 8 px.
- Shadows: `sm: 0 1px 2px rgb(26 28 32 / .06)` and `lg: 0 8px 24px rgb(26 28 32 / .10)` for things that float (menus, toasts, sheets; cards in hand `sm`, lifted card `lg`). Things that sit on the table use a **solid edge** instead (see "Naija table look").
- No visible gradients on UI chrome (a gradient mask may fade a pattern behind text).

## Motion

| Thing | Duration | Easing |
|---|---|---|
| Button press | 80 ms | ease-out |
| Sheet / dialog | 200 ms | cubic-bezier(.2,.8,.2,1) |
| Card play (hand → pile) | 260 ms | same |
| Seed hop | 90 ms per square | ease-in-out |
| Dice roll | 600 ms | custom |
| Turn change highlight | 300 ms | ease-out |

Reduced motion: durations ÷ 3, no bounces, no shaking.

## Core components (`packages/ui`)

Button (primary/secondary/ghost/danger), IconButton, Input, Select (DOB), Sheet (bottom on mobile), Dialog, Toast, Tabs, Avatar (initials fallback, status ring: online green / away amber / bot grey), SeatChip (avatar + name + card count + timer ring), TurnBanner, TimerRing, Countdown, EmoteBar, ChatPanel, RulesSheet (game-specific form), ShareSheet (WhatsApp, copy link, copy code), RoomCodeInput (6 boxes, auto-advance), Leaderboard row, MatchHistory row, Empty state.

Game pieces: WhotCard, WhotHand, WhotPile, ShapePicker, LudoBoard, LudoSeed, Die, SnakesBoard, Token, TttGrid, RpsPicker, Bracket.

## Layout

- Mobile first; max content width 1120 px on desktop.
- Game screen (portrait): top bar (room code, menu, connection dot) → opponents row → board → your area (hand / seeds / buttons) → emote bar. No page scroll during play.
- Landscape and desktop: board centred. Chat (as built, Phase 15) is the same sheet everywhere: a round button at the bottom right with an unread dot, 3 s bubbles at the top.

## Voice & copy

| Do | Don't |
|---|---|
| "Your turn" | "It's your time to shine!" |
| "Tunde is offline (0:42)" | "Connection lost for user" |
| "Pick 4 or defend" | "A penalty has been applied" |
| "Room full" | "Oops! Something went wrong 😅" |

## Brand

- Name: **GameHub** (wordmark in Bricolage Grotesque 800, "Game" in ink, "Hub" in brand green).
- Mark: a simple rounded square split into four quadrants (nod to the Ludo board) with one quadrant in brand green. SVG, works at 16 px.
- Favicon/PWA icon from the mark.

## Marketing and auth pages (decided Oct 2026)

- **Feel:** "warm Naija table". Paper background, drawn game pieces, and an Ankara-inspired geometric repeat used sparingly: behind the hero art, on the auth brand panel, and as thin divider strips.
- **Landing:** hero with game-table art (Whot hand, Ludo board, dice, seeds) and "Your games. Your people. No wahala."; buttons "Play free" (→ sign up) and "I have a room code" (→ `/join`). Then: The games (5 tiles, Whot tile wide), How it works (3 steps), Built for real phones and networks (4 points), FAQ (native `<details>`), closing "Your table is waiting." band.
- **Auth:** split screen on laptops (form left, green brand panel right with the table art and a line that changes per page); phones get the form only. Google button on top. Sign-up is one page: email, password (show/hide + live "at least 8 characters" tick, no confirm box), date of birth as Day/Month/Year native selects. Verify screen: envelope art, "Open Gmail" for Gmail addresses, spam hint, 60 s resend countdown, "Wrong email? Start again".
- **Onboarding:** username with live availability check and 3 tap-to-use suggestions. Google users see a date-of-birth step first ("Step 1 of 2").
- **Art pipeline:** drawings are React components in `packages/ui/src/art`. Decorative ones are exported to `apps/web/public/art/*.svg` with `pnpm art` (committed; a unit test fails if they drift) and shown with `<img>`, so they're cached once and kept out of page HTML/RSC payloads. The pattern is a CSS background (`bg-ankara`, `bg-ankara-brand`).

## Signed-in chrome and settings (decided Oct 2026)

- **App header:** logo left; on the right a single avatar button with a chevron that opens the account menu (avatar, @username, email · Settings · Terms & privacy · Log out, separated). Keyboard: arrows, Home/End, Escape.
- **Avatar:** Google photo when there is one; otherwise the username's initials ("tunde_o" → "TO") on a game-piece colour derived from the username, with ink text where white would fail contrast.
- **Settings:** left sidebar on laptops (Profile, Account, Security, Game preferences), each section its own URL under `/settings/*`; on phones `/settings` is a list of sections and each section has a "‹ Settings" back link. Sections are grouped cards of rows (label, value, action on the right). No forms on the page: "Change" opens a dialog (centred card on laptops, bottom sheet on phones; native `<dialog>`). Delete account sits alone at the bottom of Account in a red-bordered "Danger zone"; the outline-red button opens a dialog that needs the username typed (and the password, or a fresh Google sign-in).
- **Preferences** save as each switch is flipped and flip back if the save fails.

## Rooms and the game table (decided Oct 2026)

- **Home:** game tiles first (art, name, players); playable games show "Play with friends", others "Soon". Room-code box above the tiles.
- **Create room:** step-by-step sheet with progress dots — Rules (Naija Standard or Custom) → Empty seat (wait for a friend, or play a bot + level) → Review → Create.
- **Lobby:** big room code (tap to copy), "Share on WhatsApp" and "Copy link", seat list (host crown; host can add a bot per empty seat or remove a player; "Shuffle seats" for the host once two seats are taken), a card with the game, its rules and "Goes first: …", sticky Start for the host / "Waiting for @host to start…" for others.
- **Edit room (host, lobby only; decided with Best, Oct 2026):** an Edit button on the rules card opens the same step-by-step setup sheet, filled in: Game → Players → Rules → Seats (with "Who goes first": Random / Turns / Winner / Seat 1, and one line explaining the pick) → Review → "Save changes". Games and player counts that can't hold the people already seated are disabled with the reason ("Up to 4 players. 5 are here.").
- **Table (portrait):** top bar (Home, code with connection dot, ☰ menu) → opponent card → round label → board → turn banner (accent "Your turn") → your card. Timer ring around the active avatar; away players greyed with an offline countdown; bot badge when a bot covers a seat.
- **Game over:** result card slides up over the final board — "You won!" / "@x won" / "It's a draw", both scores, Rematch (back to the lobby, same room) and Back home.
- **Menu:** Rules of this room, Sound on/off, Share room link, Leave game (confirm; a bot takes the seat mid-game).
- **Connection:** nothing for blips under 3 s; then an amber "Reconnecting… your seat is held for 0:57" bar; after the grace, "A bot is playing for you…".

## Rock Paper Scissors (decided Oct 2026)

- **Art:** drawn objects (grey stone, sheet of paper, red-handled scissors), `ThrowArt` in `@gamehub/ui`. No hand gestures.
- **Duel screen:** opponent card on top, their face-down card (Ankara-pattern back with the logo) with "✓ @x has thrown" / "@x is choosing…", the throw line ("Throw 2", "Paper covers rock. You win the throw"), the score, your card, then three big square throw buttons at the bottom and your seat card.
- **Reveal:** "Rock… Paper… Scissors… Shoot!" beats, then both cards flip together; winner lifts with a green border, loser dims. The score stays hidden until the flip.
- **Setup:** an extra first step "How many players?" (2–8; 2 = duel, 3–8 = knockout).
- **Bracket:** rounds as tabs (Quarter-finals · Semi-finals · Final), one row per match with avatars, scores, a check for the winner, "Live" for matches in progress, "Bye, straight through".
- **Waiting / knocked out:** status card ("You're through to the final", "You have a bye this round", "Knocked out in the semi-finals"), live match cards with thrown ticks and last throws, then the bracket.
- **Results:** podium card (1st with crown icon, 2nd, joint 3rd) and a list for the rest; duels show the two scores. Rematch and Back home.

## Whot (decided Oct 2026)

- **Cards:** classic Nigerian Whot — white face, maroon (`--color-whot`) shape in the centre, number with a small shape in two opposite corners; Whot 20 shows "WHOT". Maroon back with "WHOT" written sideways (`WhotCardBackArt`). Drawn as inline SVG (`components/room/whot/whot-card.tsx`), no image files.
- **Table (portrait):** opponents sit round the table in play order (clockwise from your left), like poker apps in portrait; nobody is ever cut off or scrolled. Seats per opponent count: 2 → top-left, top-right; 3 → left, top, right; 4 → left, top ×2, right; 5 → left, top ×3, right; 6 → two each side + top ×2; 7 → two each side + top ×3. The market and call card sit on a soft oval "table" (`bg-board`) in the middle. Below: event line ("General market!", "@ada picked 2") → turn banner → LAST CARD / Check up pills → your hand → your seat card. Short screens (≤ 700 px tall) tighten the spacing so a 360×640 phone fits without scrolling.
- **Opponent seat:** the player on turn is lifted slightly with their name in an amber pill; people show their draining timer ring, bots (no clock) a spinning "thinking" arc (also in Tic-tac-toe, with "Thinking…"). Avatar, maroon card-count badge on its corner (amber place badge once they're out in Play on), short name ("Bot 2", "@ada"), amber LAST CARD tag, offline / bot-covering icon.
- **2 players:** a full-width face-off card on top (avatar, name, timer, their face-down hand fanned with the count), like Tic-tac-toe.
- **Hand:** overlapping gentle fan, sorted by shape then number. On your turn playable cards lift 6 px and the rest dim to 55 %. Tap a card to play it; a refused tap shakes the hand and says why ("Doesn't match", "Play a star").
- **Penalties:** red "Pick 4" tag on the market and a red banner "Pick 4 or defend with a 2" (or "Pick 4. Tap the market").
- **LAST CARD:** amber pill that pulses while you can declare; turns green with a tick once said.
- **Shape picker:** bottom sheet "Call a shape" with five big shape buttons.
- **Rules sheet:** grouped sections (Dealing, Special cards, Penalties, Last card, Ending) with switches and segmented choices; a strip on top shows "✓ Naija Standard" or "Custom rules · Reset to Naija Standard".
- **Results:** sheet with every place, cards left and hand total; "Market finished. Lowest total wins." when it ended by count. Rematch and Back home.
- **Sound:** short generated WebAudio tones (play, market, special, penalty, last card, your turn, win). Off when the player turned sound off.
- **Bots** in a room with more than one are numbered ("Bot 2 (Hard)").

- **Decking (Oct 2026):** during your deck, only cards that continue it glow; the banner says what fits ("Deck another 3, or tap Done"); a dark **Done** pill sits where Last card / Check up go; the market can't be tapped. Others see "Ada is decking". The message line says "Ada decked 3 cards" and "Suspension x2. 2 players miss a turn".

## Ludo (decided Oct 2026)

- **Layout:** board fills the width; each player's panel sits outside their corner — two above the board, two below (like Ludo King). Panel: avatar with timer ring (people) or thinking arc (bots), a colour dot, name (amber pill on their go), "2/4 home" (or "Offline 0:42" / "Bot playing" / place), and the die when it's their go.
- **Board turned** so your colour is always bottom-left; everyone sees it from their own side. Spectators see seat 0's side.
- **Board (soft and light, Oct 2026):** no grid lines — every square is a soft rounded tile with a small gap; yards in a pale tint of their colour with a thin coloured border and pale resting spots; colour only where it means something: start squares, home lanes, and soft centre triangles; faint stars on safe squares (`board-base.tsx`).
- **Seeds:** flat discs in the player's colour with a white rim and the seed number (dark text on yellow); seeds of one colour on one square stack into one disc with a count badge; mixed colours on a safe square shrink and sit side by side.
- **Moving:** after you roll, seeds that can move bob gently (a steady thin ring instead with reduced motion) and a faint dot shows where each would land; tap one and it hops square by square (90 ms a hop). One real choice: it moves by itself.
- **Playback never jumps:** the board freezes at the position before a turn while the die spins, then only moves forward with the hops (`playback.ts`, tested).
- **Die:** white die with pips, border in the player's colour, in the panel of whoever is playing; yours pulses amber when it's time to roll. Tumbles 600 ms on a roll.
- **Playback:** a bot's turn (or your forced move) arrives at once and plays back in order: die, hops, capture as the hopper lands, message line ("Bot 2 sent you home", "You rolled a 6", "Three sixes. Your turn is over").
- **Results:** sheet with every place, colour dot and seeds home; Rematch and Back home.
- **Accessibility:** a screen-reader list describes every player's seeds (in the yard / on the board / home).

## Snakes & Ladders (decided Oct 2026)

- **Layout:** players in a row on top (4 per row, 2 rows for 5–8), board full width, status line, your panel with the big die at the bottom. No turn banner: "Your turn" sits in your panel. The board caps its width by screen height so the die never drops off a 360 × 640 phone.
- **Board:** soft and light like Ludo: rounded tiles in pale bands (`#E8F3EC`, `#FCEEE1`, `#E8F0FB`, `#F4EAF5`, `#FAF2D9`), ladders in warm wood (`#B9824F` rails, `#CF9D6C` rungs), tapered snakes with belly spots and eyes, a gold star on 100.
- **Tokens:** pin markers, the head shaped by seat (circle, triangle, square, diamond, star, hexagon, cross, pentagon) with the player's initial. Shape + colour + initial: never colour alone.
- **Motion:** hop 110 ms a square, slide 700 ms along the ladder or snake curve, die tumbles 600 ms. Reduced motion: no tumble, no bob.
- Full details: `games/snakes-and-ladders.md`.

## New games (Phase 7 onward) — design rules (UI questions with mockups go to Best before each game's UI is built)

### Chess
- Squares: light `#F2E6D0`, dark `#B88A5A` (warm wood within our paper palette); last move `--accent` at 35 %; check ring `--danger`; legal dots `--ink` at 25 %.
- Pieces: Cburnett set (BSD, credited). Board turned so your pieces are at the bottom; coordinates in `--ink-3` on the board edge.
- Player cards above/below the board with **clock** (tabular, `--font-display` 28 px; running clock filled `--accent-soft`, ≤ 10 s `--danger-soft`).
- Components: `ChessBoard`, `ChessClock`, `MoveList`, `PromotionPicker`, `DrawOfferBanner`, `ClaimSheet`.
- **As built (decided with Best, Oct 2026):** opponent's card above the board, yours below (avatar, colour dot, name, captured pieces with "+2", clock box: grey when idle, amber when running, red under 10 s with tenths). Board full width, capped by screen height (`max(16rem, 100dvh − 22rem)`) so a 360 × 640 phone shows everything; coordinates inside the edge squares. Tap a piece for dots (rings on captures), tap a dot, or drag. Premove squares in slate. Moves as one scrolling strip (tap to look back, "Back to game"). Offer/takeback banners with Accept/Decline. Toolbar of four icon-over-label buttons (Draw or Claim or Abort, Take back, Resign with a confirm, Flip board) so four fit across. A soft tick each second when your clock is under 10 s. Result sheet: who won and how, Rematch, Copy game (PGN), Back home. The setup sheet's time step is a tile grid grouped Bullet / Blitz / Rapid plus No clock; "Who goes first" reads "Who plays White".

### Draughts ("Draft" in the UI)
- **As built (decided with Best, Oct 2026):** the chess layout (opponent's card above, yours below, move strip, rules line, status line, four-button toolbar, typed moves and Copy position on computers, result sheet with Copy game (PDN)).
- Board: green and cream like Chess.com (`#769656` / `#EEEED2`); square numbers small in the top-left corner of each dark square, drawn over the seeds; last move (start and every landing) tinted amber. Naija orientation by default (long diagonal on your right), shown as "Naija board" in the rules line.
- Seeds: **crimped bottle caps, no brands**: light = **red** (`#D33A2C`), dark = **green** (`#1F7A3D`), each with a white inner ring and a shadow so the green cap stands out on the green square; king = two caps stacked with a gold crown. The UI names the sides Red and Green.
- Moving: tap a seed (dots on where it can **end**), tap the final square: a whole multi-capture in one tap. Only when two different captures end on the same square does it ask for the hops ("Two ways to get there: tap the squares you land on, in order"). Drag works too.
- Hints: seeds that can capture get an amber ring; the status reads "You must take" (or "You must take 3" under the majority rule). Huffing: the seed you may huff gets a dashed red ring and "Missed capture: tap the red ring to huff".
- Captured seeds fade out together after the move (Turkish strike made visible).
- Components: `DraughtsBoard`, `DraughtsTable`, `DraughtsResult`; shared with chess: `PlayerCard`, `MoveStrip`, `ToolButton` (`components/room/board-games/`).

### Property game (Naija Plots)
- Board: square loop, round-cornered tiles with a colour band on the inner edge; our group colours (`games/property.md`): Clay `#A0674B`, Sky `#5BB5E0`, Coral `#E4717A`, Sunset `#EE8A2B`, Palm `#3E9B5F`, Gold `#D9A520`, Forest `#1F6F4A`, Royal `#3B4BA8`. Transport tiles with a simple vehicle glyph; utilities with a bulb / tap glyph. **No red banner, no Monopoly-like typography or tokens.**
- **Decided with Best (Oct 2026), after research (richup.io, the official app's store screenshots, Dribbble):**
  - **Full board on every screen**, the whole loop always visible (no follow camera). On phones the tiles are small: they show the colour band and city badge; tap any tile for its plot card. The centre panel holds the dice, the action buttons (Buy / Auction, Build, End turn) and the latest news line.
  - **Tiles:** group colour band, area name (hidden on small tiles), a **city badge** (LAG, ABJ, PH, IBD, ENU, KAN — our answer to richup's flags) and the price. Owned: a strip in the owner's colour along the inner edge; houses as small blocks, hotel as one wide block; mortgaged greyed with a diagonal line.
  - **Board style:** cream board and tiles (`#F7F1E3`) with ink lines, a thin **Ankara-style pattern band** around the centre panel, "Naija Plots" small in the middle.
  - **Tokens: Naija things** in the player's colour: danfo, keke, okada, generator, jollof pot, gele, talking drum, football (flat icons, ours). Picked in the lobby; bots get the first free one.
  - **Players:** a strip of chips **above the board** (token, name, cash; the player on turn lit up), scrolling sideways with 8 players; tap a chip for their plots and net worth.
  - **Trade:** a **two-column sheet** (You give / You get): plot chips, cash − / +, a hint when a trade completes a group, Send. The receiver sees the same sheet with Accept, Counter, Decline; offers expire after 60 s.
  - **Auction:** in the **board centre**: the plot, high bid and bidder, a countdown ring (8 s, resets on each bid), +₦10k / +₦50k / +₦100k, a custom bid and Pass. The board stays visible.
  - **Movement:** dice **tumble** in the centre (~0.9 s), then the token **hops** square by square (90 ms a square, soft tick, like Ludo). Bot turns play back at the same pace.
  - **As built (Oct 2026):** the board is HTML on a CSS grid (12 units: 1.5-unit corners, 9 tiles a side) in a size container, so text scales with `cqw`; names show from a 480 px board up, the city badge and price always. Tokens sit on the line between a tile and the centre (several in a row, a second row inside) so tile words stay readable; owned transport and utility icons take the owner's colour; the owner's strip sits just inside the group band; houses green blocks on the band, a hotel one red block. Tap any tile for its plot card (rents, the price of each house, build / sell / mortgage with the reason when not allowed, the bank's houses and hotels left). Toolbar: My plots (with your cash; a Build button on each row you can build on) and Trade. Owing money: "Raise it for me", "Choose myself" (My plots) and "Go bankrupt" (asks to confirm). Can't afford a plot: a link to My plots to mortgage. On small boards the auction shows name, price, ring, three quick bids and Pass; a custom amount from a 420 px board up. Each token has its own colour; people pick one in the lobby ("Your token", a 4 × 2 grid; taken ones greyed with the holder's name), bots and anyone who doesn't pick get the first free one in seat order.
  - **Studio white/sage 2.5D tabletop & turn animations (Dec 2026):** pure CSS 3D + inline SVG (zero WebGL / 3D libraries). Crisp alabaster/sage studio board (`#FFFFFF` tiles, `#F7FAF8` recessed centre matte framed in subtle sage Ankara, signature tinted landmark corners with an inset Police Post barred cell vs. visiting lane) sitting on a physical 3D tabletop slab edge (`transform-style: preserve-3d`, zero `overflow: hidden` in the 3D stack so dice and pieces never clip). Desktop defaults to 2.5D (`15°`), phones default to Flat, with a **2.5D / Flat** toggle visible on both (`10°` gentle phone tilt). Sculpted shaded 6-sided 3D dice (`Die3D`) lifted above a recessed felt tray with scatter toss, clatter bounce, and `"Doubles!"` flash; upright counter-tilted 3D pawn standees with squash-and-stretch hops, landing ripples, and Transport Express / Police Post flight arcs; sliding-down / sliding-up metallic jail bars; 2.5D architectural SVG houses & hotel towers; interactive 3D tile lift on hover and breathing active-tile spotlight; two-sided 3D flipping Gist/Hustle cards (Ankara card back to crisp front); arcing `₦` coin burst trails on rent, Payday, Owambe, and Ajo; floating tile popups, player chip cash flashes, heavy-rent board thump, plus synthesized WebAudio cues (`siren`, `cash`, `build`, `gavel`, `swoosh`, `cardFlip`). Every motion honours `prefers-reduced-motion`.
- Money always "₦38k", "₦1.2M".
- Components: `PropertyBoard`, `Tile`, `TitleDeedSheet` (our name: "Plot card"), `AuctionPanel`, `TradeComposer`, `NetWorthStrip`.

### Football Draft
- **No FC look-alike.** No shiny gold/blue/purple card tiers, no shield-shaped card, no "FUT"-style rating corner. Our card: a **rounded rectangle** on `--surface` with a thin top band in the tier colour (Elite `#1A1C20`, Star `#0E7A4E`, Strong `#2F6FD6`, Solid `#8A8E94`, Squad `#C9BFAF`; Legends get an Ankara-pattern band; Wonderkids a small sprout icon), OVR as a plain big number left, short name, position chip, nation flag, club as small text, six face stats in two rows of three. No photos — a monogram (initials) in a circle.
- Pitch: mowing stripes in two greens (`#2E7D4F` / `#2A744A`) with white lines at about 45 % opacity; players as rating discs (see the Oct 2026 redesign below).
- Match screen: scoreboard bar (team names are the managers' names), minute, ticker row; commentary feed (newest on top, big moments as cards); half-time sheet with subs and tactics.
- Components: `PlayerCard`, `OptionSet` (5 cards in a scroll-snap row), `Pitch`, `FormationPicker`, `TacticsSheet`, `CommentaryFeed`, `MatchTicker`, `LeagueTable`.
- **Decided with Best (Oct 2026), after research (Dribbble fantasy-draft and live-score shots, FotMob's timeline, Football Manager's touchline shouts and its mobile reviews: cramped tactic screens, fiddly buttons):**
  - **Draft:** your **pitch on top** filling up as you pick (the slot being picked glows), team rating and chemistry above it, the **5 option cards in a sideways scroll-snap row** under it, pick ring (20 s) in the header.
  - **Card:** the band card above (white rounded, tier band, Legends Ankara band, Wonderkid sprout, big OVR left, initials circle, short name, position chip, flag, club small, six stats in two rows of three).
  - **Arrange:** **tap one, tap another** to swap (pitch slots and bench); drag also works on computers. A red "−6" badge on a player out of position; team rating updates live. Buttons: Tactics, Roles, Ready.
  - **Match:** scoreboard bar (managers' names, score, minute) and ticker (possession, shots (on target), xG, corners, cards), then the **live 2D viewer** (the Oct 2026 redesign below; it replaced a strip showing which third the ball was in), then the **commentary feed** (newest on top; goals, red cards and penalty misses as cards).
  - **Live decisions:** four **one-tap shouts** at the bottom (Attack, Hold, Press, Counter), each a full tactic; **Manage** opens a sheet with subs (n left), roles and tactics. Shouts and changes show in the feed for both sides.
  - **Tactics sheet:** chips for "With the ball" (Balanced, Short, Long, Counter) and "Without it" (Balanced, Press, Mid block, Deep), each with a one-line hint of what it beats ("Long: goes over a press"); **More** reveals line height, width, tempo and players in the box. **The opponent's current style is shown** ("They play: Press + Short").
  - **Big moments:** goal card slides into the feed, the scoreboard pulses, a short crowd sound (respects the sound setting); red cards and missed penalties get a smaller card. No full-screen splash.
  - **Redesign, decided with Best (Oct 2026), after he found the pitch cramped and asked for a live viewer:**
    - **Rating discs:** a filled slot is a white disc with the OVR, its ring coloured by chemistry (grey none, amber some, green full; a key sits under the arrange pitch), a red corner badge when out of position, and the short name in a dark pill tucked under the disc. Empty slots: dashed circle with the position. Rows are spread over the whole pitch so nothing overlaps at 360 px.
    - **Formation list:** one row per option: a small dot diagram (solid dots on stripes, no lines), the name, and a plain line on its lean ("Attacking · wingers, a flat midfield"), worked out from the unit weights and the shape.
    - **Live 2D viewer:** a sideways pitch under the ticker with all 22 players as dots in the team colours (shown next to the names on the scoreboard). **Physics rebuild (decided with Best, Oct 2026: "the dots should move realistically, physics based"):** `live-sim.ts` (`LiveSim`) plays the shared timeline (`modes.md`) in metres on a 105 × 68 pitch at a fixed 30 steps a second. The ball rolls and slows (a pass about 18 m/s off the foot), flies in an arc (long balls, crosses), or is struck (shots); a pass is never longer than the ball could travel in its time. Players have a top speed from their pace (5–7.6 m/s, less when tired), accelerate at 4 m/s² and brake at 6, keep 1.4 m of personal space, and re-read the game every 0.25 s. The whole move is planned at its first touch, every reception spot within reach of both the receiver and the ball; a receiver who is late goes and gets the ball. Each pass moves the attack on 12–18 m (a long ball 30), stopping short of the box until the final ball; crosses go to the near post, far post or the spot. Off the ball: sides slide with it, the nearest defenders press (with hysteresis so they don't flicker), markers stay goal-side, the keeper tracks the ball and dives. Dead balls (fouls, offsides) stop play with the fouled man by the ball; a free kick in a good area is placed 20–26 m out with a three-man wall 9 m off it, and the taker shoots from there. `live-pitch.tsx` writes the positions straight to the DOM each frame; a » shows while a quiet stretch plays sped up. The name of the man on the ball shows under him; a booked player's dot rings yellow or red, and a sent-off player leaves. On a goal the ball goes into the net, the goal lights up, the scorer runs off with teammates following, and a "GOAL · Name 34'" banner shows, then back to kickoff. **Shoot-outs** (decided Oct 2026, Best: "penalties should be shown"): both teams in the centre circle, the taker walks up, the keeper dives (the wrong way when it goes in), a small "Scored · Name" / "Saved by Keeper" pill at the top; the next taker walks up while the result is shown, and the keepers swap from beside the goal. Built only from the match events (never the live state ahead); movement is off under reduced motion; the pitch is hidden from screen readers (the commentary carries the same moments).
    - **Ball physics (Oct 2026, after "passes like a bullet"):** a pass or shot uses all the time until the next moment; ground passes curl slightly and slow as they roll, long balls and crosses bend and hang with a shadow on the grass, shots barely slow. Receivers are one of the three nearest teammates in the right area. The man on the ball shields it when someone is tight on him; the nearest presser is kept unless someone is clearly closer.
    - **Red card (decided with Best):** the player's dot rings red with a "RED · Name" tag and he walks to the nearest touchline (3.2 s) while a red "Red card · Name" pill shows at the top; afterwards your Manage pitch shows him greyed with a red card.
    - **Stamina (decided with Best):** your own players only: bars under each disc in Manage (green, amber below 55, red below 40) and in the Roles list, an amber or red marker on their dots on the live pitch, and a private "out on his feet" line.
    - **Match length (decided with Best, Oct 2026):** four chips (Quick 40 s, Standard 60 s, Long 2 min, Full 4 min) and a Custom stepper (20 s to 10 min per half, 10 s steps up to 2 min, 30 s above), with "A match takes about N minutes" under it; Playback: Highlights (default) or Every minute.
    - **Matchup meter and assistant (decided with Best, Oct 2026):** under the live pitch a slim "Tactics" bar from the middle (green to you, red to them) with Even / Edge to you / Big edge to them and the biggest reason in one line; the assistant's tip as a green card at the top of the commentary ("Assistant", the tip, **Not now** and **Do it**).
    - **Timeouts (decided with Best, Oct 2026):** the control row is Manage · Timeout · N left (solo: Manage · Pause · Skip half); while one runs, an amber card like half time ("Timeout · 0:14", who called it, Manage, and Resume for the caller); the live pitch and the clock freeze.
    - **Instructions (decided with Best, Oct 2026):** a 4th Manage tab: Attack through (Left / Centre / Right / Mixed chips, with "You'd run at: Name OVR POS" for that side), Man-mark their best (their 3 best outfielders and Nobody), Press when he has it (their 3 poorest passers with PAS, and Nobody). Tab labels drop to 12 px so all four fit at 360 px.
    - **Team talk (decided with Best, Oct 2026):** in the half-time card under the hint, "Team talk" with Fire up / Calm down / Praise / Demand more in a 2 × 2 grid; once chosen, the squad's reaction in one line (green when it went well, red when it didn't).
    - **Match report (decided with Best, Oct 2026):** a card titled "Match report" with the score, the reasons as bulleted lines, a stats block (shots on target, xG, possession, corners, cards; home left, away right), "Who was on top" momentum bars (home up in blue, away down in orange, goals as rings), and two rating columns sorted high to low (green chip 7.5+, red under 6, a "POTM" pill). Ratings also show live in Manage → Roles next to the stamina bar.
  - **As built (Oct 2026):** `components/room/football/`: `PlayerCard`, `Pitch` (rating discs, the keeper at the bottom on his own), `FormationShape`, `LivePitch` (with `live-sim.ts` and `live-play.ts`), `DraftView`, `TeamEditor` (tap-swap; bench below), `ManageSheet` (Tactics / Subs / Roles tabs), `MatchView`, `ResultsView`, `FootballTable`. The shout bar is four shouts in a row, then Manage (with subs left) and, in a solo run, Skip half. Plain fouls get no commentary line (they flooded the feed); bookings do. The score, clock and ticker come from the events already shown (`playback.ts`), never from the live state, which runs about 5 s of screen time ahead.

### Tournaments
Decided with Best (Oct 17 2026, mockups):
- **Entry:** a "Run a tournament" card on Home under the game grid (trophy icon, "Set one up"), opening `/t/new`. The join box shows 6 boxes for a room code; "Got a tournament code?" under it switches to 7 (Best, Oct 17: seven boxes by default looked wrong for rooms). Its button reads "Join room" / "Join tournament".
- **Setup (`/t/new`, and the host's Edit in the lobby):** name, Players stepper (4–32), "Bots fill empty places" + level, then the stages as numbered cards ("1 · Whot · Tables of 4 · top 2 go through") with the flow line ("8 → 4 → 1") in brand green; tapping a card opens its sheet (game grid, Players per table stepper, Go through stepper, or for knockouts "Players left after this stage" and "Each match: 1 game / Best of 3 / Best of 5"; for the last stage "The final: One table / 1v1 knockout"; the game's own rules sheet folded under "Rules"). Add stage at the bottom; the plan's problems in a red alert; otherwise "Uses about N% of GameHub's free daily capacity" (red warning above 15 %). Toggles: Start by itself when full, Others can watch.
- **Lobby:** name and summary, the share panel ("Tournament code"), the plan, players (online dimming, host crown, host can remove), Join / Leave, host: Start · bots take N places, Cancel tournament.
- **Bracket:** your status card (You're playing + Go to your table, You're through, You have a bye, Knocked out, You won the tournament), final places once finished, stage tabs, then one card per table (place, name, a green tick for who went through, Live with a watch link, "A tie decided by coin toss"), knockouts as rounds (Final, Semi-finals…) with "Bye, straight through".
- **"Your table is ready" sheet:** stage · game · table, who's there, **Go now (5)** counting down (goes by itself), Stay here.
- **At the table:** the top bar's back link reads "Tournament"; an amber strip under it ("Stage 2 · Ludo · Table 3", and "Best of 3 · 1–0"); before the start a "Your table" list with "Starting when everyone's here, or in N s"; after each game a card over the result: "Next game coming up" (series) or "Table finished" with **Back to the tournament (5)** (goes by itself).

### Quick match, profile, leaderboards (decided with Best, Oct 17 2026, mockups)
- **Quick match:** a secondary "Quick match" button under "Play with friends" on each game tile, opening a sheet: players (chess: a 3-column clock grid with Bullet/Blitz/Rapid under each; draughts: Naija (10×10) / English (8×8)), one plain line on rules and ranking, **Find players**.
- **Queue page** (`/play/quick`): "Finding players · Chess", "1 of 2 found", seats filling as avatars, "Bots join in 0:12 (the game won't be ranked)", a Keep waiting for players switch, Cancel. Straight into the room when found. "You're already in a game" (Back to your game) and "Nobody came this time" (Try again).
- **In the room:** a green strip "Quick match · 3+2" with "Ranked" (or "Not ranked (bots)"); the waiting list before the start; each result card's Rematch reads **Play again** (same queue). Ranked chess/draughts: "@ada left. Claim the win?" with Claim win / Wait.
- **Profile** (`/u/<username>`, "Your profile" in the account menu): avatar, @name, playing since, tournament wins and podiums, football solo-run best; a 2-column grid of game cards (pool name, rating or "Placement n/10", played · win % · streak); Recent: game and clock, Won/Lost/Draw or place, the rating change in green or red, how long ago.
- **Leaderboards** (`/leaderboards`, in the account menu): game chips, variant chips where there are pools, This week | All time, the top 100 (your row highlighted as "You").

### Friends, invites, watching (decided with Best, Oct 17 2026, mockups)
- **Friends page** (`/friends`, "Friends" in the account menu with a count of requests): add by @username, Requests (Accept / Decline), Online (green dot, "In Ludo" / "In a tournament" / "Online", **Watch** when they're playing), Offline, Requests you sent (Cancel).
- **Home strip:** "Friends online · N" with avatars, dots and what they're doing; tapping one in a game watches it, otherwise opens their profile. Hidden when nobody's on.
- **Invites:** "Invite friends" under the share panel in room and tournament lobbies opens a sheet of friends (online first) with Invite (then "Invite sent." or "They're not online right now."). The friend sees a card at the top of any page: avatar, "@ada invites you to Whot", a countdown from 2:00, **Join** and Not now.
- **Watching:** a grey bar under the top bar, "Watching @kemi · Ludo" with an eye icon and Leave; players see an eye and the number watching next to the room code.
- **Profiles:** Add friend / Request sent · Cancel / Accept friend request / Friends ✓, and a ⋯ menu with Remove friend and Block (Unblock once blocked).

## Naija table look (decided Oct 18 2026)

Best: the layouts stay; the signed-in app looked "plain and AI" (every page the same white card, one green for everything, the art stopping at the sign-up pages). Chosen from mockups: warm and tactile, a colour per game, app pages first (game boards untouched).

- **Tiles, not flat cards.** `tile` utility: surface, 1 px `--line` border, 16 px radius and a solid 3 px edge underneath (`--line-edge #D6CEBD`), like a piece on a table. Floating things (menus, toasts, sheets) keep the soft `lg` shadow.
- **Press-down buttons.** Primary and danger have a 4 px darker edge (`--brand-strong` / `--danger-strong`), secondary a 3 px `--line-edge` edge; pressed, the button sinks into it (translate 2–3 px, edge shrinks). Labels bold.
- **Woven strip** (`strip` utility, `public/art/strip.svg`: green, gold, ink, red, paper triangles) under the app header, the tournament header, and at the foot of Ankara banners.
- **Game colours** (`.tone-<game>` sets `--g`, `--g-soft`, `--g-pat`; white text on `--g` and `--g` text on `--g-soft` both pass AA):

| Game | `--g` | `--g-soft` | Pattern |
|---|---|---|---|
| Whot | `#7A1F2B` | `#F7E8EA` | the five shapes |
| Ludo | `#BB3428` | `#FBE9E6` | yard squares and a ring |
| Snakes & Ladders | `#467318` | `#EDF4E1` | waves |
| Tic-tac-toe | `#3B4BB8` | `#E8EAF9` | X and O |
| Rock Paper Scissors | `#A84D15` | `#FCEDE1` | rock, paper, scissors |
| Chess | `#7A4F26` | `#F5ECE2` | checks |
| Draughts | `#17767A` | `#E0F1F1` | men |
| Naija Plots | `#8A610E` | `#FBF2DC` | houses |
| Football Draft | `#23793A` | `#E3F2E6` | mowing stripes |
| Sabi | `#1D3B64` | `#ECF2F9` | question tiles |
| Jackpot | `#9E4B18` | `#FDF0E7` | card diamonds |
| Master & Scum | `#27303F` | `#EEF1F5` | crowns |
| Tournaments (`trophy`) | `#9A5F0C` | `#FCF1DD` | stars |

  The `pat` utility paints `--g-pat` in `--g` at 13 % (a CSS mask, so one SVG works in every colour).
- **Where colour goes:** game tiles (tinted art panel with the pattern, a 4 px game-colour rule, a players pill), the room top bar (a 6 px game-colour stripe), the room code panel, the lobby's rules card, profile game cards and recent rows, leaderboard chips, tournament stage badges.
- **Page banners** (`PageBanner`): the top of Home (Ankara repeat and the strip), Friends (Ludo), Leaderboards (the chosen game), profile (Ankara, avatar), New tournament (trophy). Title in Bricolage, a drawing on the right (hidden on phones when the title is a username).
- **Room codes on tiles:** each letter on its own little tile over the game's pattern.
- **Empty states** (`EmptyState`): a drawing, one line, what to do next, on a dashed paper panel. No empty white boxes.
- **Section labels:** `eyebrow` (12 px, 800, 0.12 em tracking, uppercase); page section titles in Bricolage 20 px.
- Settings stay calm (tiles only, no banner).

### Game screens (pass 2, decided Oct 18 2026)

- **Table cloth.** Once a game starts, the play area sits on the game's cloth: `cloth` (the game colour mixed 13 % into paper) with its pattern at 7 %. Boards, cards and player bars sit on it as tiles. The quick-match queue uses the same cloth, with the game's drawing bobbing while it searches.
- **Turn banners.** Yours: gold with a solid darker edge. Someone else's: a white tile on the cloth. "Pick 2!"-type warnings: red tint with a red edge.
- **End of game** (`ResultShell` / `ResultHeader`, every game): the game's colour across the top with its pattern in white, the winner's avatar crowned, the title in white, the woven strip; a podium (2nd, 1st, 3rd blocks in the game's tint) when three or more people finished; then the game's own details and Rematch / Back home. Football's results page uses the same header.
- **Chat at the table.** In the lobby the chat button floats bottom right (above the Start bar). From the moment the game starts (and on the result screen) it sits in the top bar next to the menu, so it never covers a game's controls.
- Room closed, 404 and the queue's waiting state carry a drawing.

### Clean Modern Studio revamp (Dec 2026)

Rebuilt the visual language and UX across every marketing, auth, signed-in, lobby, and tournament screen into a crisp light-theme studio system (NYT Games × Linear × Chess.com light, keeping all 9 game boards intact):
- **Crisp studio tokens (`packages/ui/src/styles/tokens.css`, `apps/web/app/globals.css`):** neutral alabaster canvas (`#F7F8F6`), pure white surfaces (`#FFFFFF`), refined hairline borders (`#E3E6E0`), deep crisp ink (`#101418`), vibrant emerald brand (`#0A7B4C`), softer 12 px control / 20 px card radii, and layered `sm` / `md` / `lg` elevation replacing heavy 3–4 px retro block ledges on cards and buttons. Game patterns dialled to subtle 7.5 % opacity; table cloths airy at 8 %.
- **Core UI primitives (`packages/ui`):** sleek modern `Button` (clean elevation + `active:scale-[0.985]`), crisp `Input` / `RoomCodeInput` / `ChoiceCard` / `Segmented` / `Switch`, and 24 px rounded `Dialog` with backdrop blur.
- **Navigation & UX:** sticky translucent `SiteHeader` with section links on landing; signed-in `AppHeader` with desktop segmented pill nav and a **thumb-friendly fixed bottom tab bar** (`MobileAppNav`: Games, Friends with live badge, Ranks, Tourney) on phones (`< md`), with matching bottom safe-area padding on every app page.
- **Landing & Auth:** pure-white studio Hero with 3-metric bar and framed live-table window preview (`LAG84K`); clean 3×3 game cards with coloured accent dots and top-right player pills; crisp `How it works`, `Built to hold up`, sticky-header `FAQ`, emerald `FinalCta`, and split-screen `AuthShell` (clean borderless desktop workspace + framed emerald showcase panel).
- **Home Lounge, Social & Rooms:** streamlined Home greeting + command deck (`Got a room code?` beside `Run a tournament`), live pill `FriendsStrip`, crisp `GameGrid` (zero duplicate `"Naija Standard"` text on `/home`), clean `PageBanner` and `EmptyState`, placement progress bars on Profiles, column-headed `Leaderboards`, refined `SharePanel`, `Lobby`, `CreateRoomSheet`, `QueueScreen`, `TournamentSetup` / `TournamentLobby`, and `RoomTopBar`.

### Sabi studio trivia UI (Dec 2026)

- **Colour & identity:** Editorial Studio Navy (`#1D3B64` / `--g-soft: #ECF2F9`) — sharp, game-show clarity on light paper without using purple.
- **Responsive table (`apps/web/components/room/sabi/`):**
  - Top Studio HUD with mode pill, progress counter, and 10 fps server-synced countdown bar shifting navy → amber → rose with final-4s WebAudio ticks.
  - Scroll-snap 2–8 player scoreboard strip (`SabiPlayersStrip`) showing avatars, scores, streak flame chips, Elimination/Chain hearts, active turn ring, and leader crown.
  - Editorial Question Stage card (`SabiTable`) handling Category Pick/Sabotage 3-card stage, Secret Final Wager slider, pure-SVG CC0 Flag showcase (`FlagSvg`), letter-blank Hint bar, Chain used-answers tray, live wrong/close guess ticker, and Answer Reveal with `"Matched: …"` autocorrect pills, fair-play roast tags (`Left tab`/`Pasted`), explanation, and `"Flag / Suggest alias"` (`FlagReportDialog`).
  - Thumb-zone Action Dock with 6-Lifeline chip bar, autofocus typed input or 2×2 tactile choices (`1–4` keyboard shortcuts), and dramatic Rebound Steal buzz-in alert.
  - End-of-game `SabiResult` using `ResultShell` podium + Match Awards (`Sharpest Mind`, `Fastest Hands`, `Longest Streak`, `Steal Master`).

### Jackpot parlor card table UI (Dec 2026)

- **Colour & identity:** Warm Terracotta / Lounge Copper (`#9E4B18` / `--g-soft: #FDF0E7`) — warm Nigerian card-table energy on GameHub's crisp light studio canvas.
- **Responsive table (`apps/web/components/room/jackpot/`):**
  - Top `J-A-C-K-P-O-T` letter-rack scoreboard for 2–4 pairs (`Pair A–D`), pass direction pill (`CW`/`CCW`), round counter, and countdown badge.
  - Private Partner Huddle (`HuddleSheet`) showing real sign picker (7 Avatar Micro-Tells, 5 Naija Banter code words, 3 Card Fidgets, optional custom code word), optional Bait/Fake sign slot, partner sync status, and `Lock in sign` CTA.
  - Studio oval card table (`JackpotTable`) rotating seats so your partner always sits directly opposite you at top, with pure-SVG animated portraits (`PortraitSvg`) performing micro-tells and organic idle blinks without layout shift.
  - Crisp SVG `CardView` supporting both **Whot Shapes** (+ Wild Whot 20) and **Classic 52 Cards** (+ Wild Joker), interactive Center 4 Swap pool, thumb-zone **`JACKPOT!`** (+ `2×` Double) and **`SUSPECT!`** (`SuspectSheet`) controls, and zero-write quick-tell bar.
  - Dramatic Table-Slam Reveal (`RevealOverlay`) flipping checked hands with 4-of-a-kind badges, score delta pills, and `ResultSheet` (`ResultShell` + `Smooth Operator`, `Sharpest Eyes`, `Master Bluffer` awards).

### Master & Scum studio card table UI (Dec 2026)

- **Colour & identity:** Royal Obsidian & Crown Gold (`#27303F` / `--g-soft: #EEF1F5` with warm gold `#E8B021` Master crowns & power-card accents).
- **Responsive table (`apps/web/components/room/scum/`):**
  - Top HUD with hand progress badge (`Hand N / 5`), live **Revolution (`3s HIGH`)**, **Suit Lock**, and **Master's Decree** pills, plus turn countdown clock.
  - Opponents hierarchy rim showing social titles (`Master`, `Chief`, `Citizen`, `Vice Scum`, `Scum` — or `President` / `Naija Street` packs), golden Master crown, animated Scum `"Sweeping!"` badge on pile clears, card counts, scores, and floating zero-write hostel banter bubbles.
  - Smart Rank-Grouped Hand (`HandTray`): auto-sorted low→high (flipping in Revolution) with stacked `×2 / ×3 / ×4` count badges, 1-tap smart set selection, `− / +` & suit fine-tuner (for Suit Lock), Power-Card Foul warning chip, and big thumb-zone `PLAY` / `PASS` buttons.
  - Interactive Tax Exchange (`SwapStage`) displaying Scum's highest cards surrendered to Master, Master's return-card picker, and optional 2×2 Master's Decree selector.
  - Between-hand ladder (`HandSummary`) and final `ResultSheet` (`ResultShell` + `Iron Throne`, `Clean Sweep`, `Revolutionary` awards).

### Bingo exercise-book & Bic biro UI (Dec 2026)

- **Colour & identity:** Biro Blue (`#1E56B5` / `--g-soft: #EDF3FC`) on warm ruled exercise-book paper (`bg-board`) with a faint vertical red margin stripe and local 4-colour Bic biro pen ink switcher (Blue, Red, Black, Green — client-only preference, 0 server writes).
- **Responsive table (`apps/web/components/room/bingo/`):**
  - Top HUD with turn/bell/Sudden Death indicator, round & grid summary, 4-dot pen ink picker, and countdown pill.
  - `PaperSheet`: ruled notebook card with animated SVG biro slashes across **B-I-N-G-O** header tiles, interactive `4×4`–`7×7` grid cells with individual pen crosses, subtle 1-away dots, continuous SVG line-strike overlays across completed rows/columns/diagonals, and ink-stamp `DOUBLE STRIKE!` callouts.
  - `PrepPanel`: zero-write local **Shuffle**, **Tap-to-Swap**, and **Clear & Write `1→N²`** controls sending a single `submit_board` action on **Lock sheet — Ready!**.
  - Pulsing **`SHOUT BINGO!`** bar, compact last-call strip + expandable mobile / persistent desktop called-numbers grid, live opponent `B-I-N-G-O` letter-pip sidebar (or `? ? ? ? ?` in Blind mode) with zero-write schoolyard banter bubbles, `ShowPapers` end-of-round sheet auditor, and `ResultSheet` (`ResultShell` podium + `Intersection Sharp-Eye` award).

### The Mole architectural studio UI (Dec 2026)

- **Colour & identity:** Case-File Crimson (`#A61E4D` / `--g-soft: #FCEBF1`) on crisp daylight architectural blueprint drafting surfaces — expressive, high-contrast studio whodunit look with zero dark-theme inversion.
- **Responsive table (`apps/web/components/room/mole/`):**
  - Top HUD with map & round label, shared **Compound Task Bar**, simultaneous-step countdown badge, and tap-to-hide **Secret Role Pill** (shoulder-peek protection).
  - `FloorplanMap`: 600×420 pure inline SVG 2.5D architectural blueprint across all 4 maps (`Lagos Compound`, `Campus Hostel`, `Outpost 9`, `Grand Manor`) with room furniture props, Fog of War veils, NEPA Blackout dimming, pulsing `FIX!` crisis beacons, red `CAM` CCTV indicators, Mole dashed shortcut routes, visual-task `★ CLEAR!` proof bursts, and smooth 680 ms animated character medallions.
  - `MoleAvatarArt`: 8 distinct lobby-selectable character accessories (`Red Cap`, `Emerald Specs`, `Gold Gele`, `Cobalt Beats`, `Teal Bucket`, `Plum Crown`, `Copper Scarf`, `Rose Visor`) reusing `seat.token`.
  - `TaskModal`: 5 tactile 3-second micro-puzzles (NEPA Fuse Box, Coloured Wires, Generator Fuel Gauge, Estate Gate Pass Swipe, Sticky-Note Keypad) + Hold/Visual tasks.
  - `MeetingDesk`: Discussion/Voting countdown header, Two-Step Confirm Voting suspect grid, Ejection Reveal banner, scrollable Witness & Bot Clue feed, and 2-Tap Quick-Clue Builder.
  - `ResultSheet`: `ResultShell` victory banner, full role-revealed roster, Match Awards, and chronological **Case File Replay** timeline.





import type { GameSlug } from "@gamehub/engine";

export type GameInfo = {
  slug: GameSlug;
  name: string;
  players: string;
  blurb: string;
};

export const games: readonly GameInfo[] = [
  {
    slug: "whot",
    name: "Whot",
    players: "2–8 players",
    blurb: "Pick 2, Hold on, General market. Shout last card, then clear your hand first.",
  },
  {
    slug: "ludo",
    name: "Ludo",
    players: "2–4 players",
    blurb: "Roll six to come out, knock people off, and race all four seeds home.",
  },
  {
    slug: "snakes",
    name: "Snakes & Ladders",
    players: "2–8 players",
    blurb: "Climb the ladders, dodge the snakes, land on 100.",
  },
  {
    slug: "tictactoe",
    name: "Tic-tac-toe",
    players: "2 players",
    blurb: "Three in a row. Play a quick series and settle it.",
  },
  {
    slug: "rps",
    name: "Rock Paper Scissors",
    players: "2–8 players",
    blurb: "One-on-one or a knockout bracket for the whole group.",
  },
  {
    slug: "chess",
    name: "Chess",
    players: "2 players",
    blurb:
      "Proper chess with real clocks, from 1-minute bullet to slow games. Play a friend or a bot.",
  },
  {
    slug: "draughts",
    name: "Draft",
    players: "2 players",
    blurb: "Naija draft on the big board, flying kings and all. English checkers if you prefer.",
  },
  {
    slug: "plots",
    name: "Naija Plots",
    players: "2–8 players",
    blurb: "Buy plots from Ojo to Banana Island, build, collect rent, trade and outlast everybody.",
  },
  {
    slug: "football",
    name: "Football Draft",
    players: "1–8 players",
    blurb:
      "Draft a team of real footballers, Naija legends included, then out-think your friends on the touchline, live.",
  },
  {
    slug: "sabi",
    name: "Sabi",
    players: "2–8 players",
    blurb:
      "Beat the clock across 38 niches — Naija, Anime, Cooking, Geography & more. Steal misses, build streaks, prove you sabi.",
  },
  {
    slug: "jackpot",
    name: "Jackpot",
    players: "4, 6 or 8 players",
    blurb:
      "Pairs, secret signs and sharp eyes. Collect 4 of a kind, flash your partner the tell to shout Jackpot — or catch rivals with Suspect!",
  },
  {
    slug: "scum",
    name: "Master & Scum",
    players: "3–8 players",
    blurb:
      "Empty your hand first to claim Master and collect card taxes from Scum. Play singles, sets, 2s burns, Revolutions and 4-of-a-kind bombs.",
  },
  {
    slug: "bingo",
    name: "Bingo",
    players: "2–8 players",
    blurb:
      "Classic 1-to-25 paper Bingo. Arrange your hidden 5×5 sheet, take turns calling numbers, strike 5 lines to spell B-I-N-G-O and shout first.",
  },
  {
    slug: "mole",
    name: "The Mole",
    players: "4–8 players",
    blurb:
      "Social deduction across 4 live maps — Lagos Compound, Hostel, Outpost 9 & Manor. Finish tasks, watch CCTV, survive NEPA blackouts and vote out the Mole.",
  },
];

import {
  footballNaija,
  footballRulesSchema,
  sabiNaija,
  sabiRulesSchema,
  bingo,
  chess,
  draughts,
  jackpot,
  ludo,
  mole,
  plots,
  rps,
  scum,
  snakes,
  tictactoe,
  whot,
  type GameSlug,
} from "@gamehub/engine";

/**
 * Football Draft and Sabi load their datasets on the server / Worker; the web only needs
 * their rules schema and seat range to create a room.
 */
const football = {
  ruleSchema: footballRulesSchema,
  presets: { naija: footballNaija },
  minPlayers: 1,
  maxPlayers: 8,
} as const;

const sabi = {
  ruleSchema: sabiRulesSchema,
  presets: { naija: sabiNaija },
  minPlayers: 2,
  maxPlayers: 8,
} as const;

/** Games with an engine and a table UI. The rest show "Soon" on the home page. */
const playable = {
  tictactoe,
  rps,
  whot,
  ludo,
  snakes,
  chess,
  draughts,
  plots,
  football,
  sabi,
  jackpot,
  scum,
  bingo,
  mole,
} as const;

export type PlayableSlug = keyof typeof playable;

export const isPlayable = (slug: GameSlug): slug is PlayableSlug => slug in playable;

export function gameFor(slug: GameSlug) {
  return isPlayable(slug) ? playable[slug] : null;
}

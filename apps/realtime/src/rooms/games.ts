import {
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
  type GameDefinition,
  type GameSlug,
  type RuleConfigBase,
} from "@gamehub/engine";
import { footballGame } from "./football";
import { sabiGame } from "./sabi";

/** A game with its types erased; the room validates everything at the edges with each game's zod schemas. */
export type AnyGame = GameDefinition<unknown, unknown, unknown, RuleConfigBase>;

const registry: Partial<Record<GameSlug, AnyGame>> = {
  tictactoe: tictactoe as unknown as AnyGame,
  rps: rps as unknown as AnyGame,
  whot: whot as unknown as AnyGame,
  ludo: ludo as unknown as AnyGame,
  snakes: snakes as unknown as AnyGame,
  chess: chess as unknown as AnyGame,
  draughts: draughts as unknown as AnyGame,
  plots: plots as unknown as AnyGame,
  jackpot: jackpot as unknown as AnyGame,
  scum: scum as unknown as AnyGame,
  bingo: bingo as unknown as AnyGame,
  mole: mole as unknown as AnyGame,
};

export function gameFor(slug: GameSlug): AnyGame | null {
  // Football Draft and Sabi are built lazily on first use (keeps other rooms' cold starts tiny).
  if (slug === "football") return footballGame();
  if (slug === "sabi") return sabiGame();
  return registry[slug] ?? null;
}

export * from "./types";
export { ok, err } from "./result";
export { seededRng } from "./rng";
export { tictactoe, tttNaija, tttRulesSchema } from "./games/tictactoe";
export type { TttAction, TttRules, TttState, TttView } from "./games/tictactoe";
export { rps, rpsNaija, rpsRulesSchema } from "./games/rps";
export type { RpsAction, RpsRules, RpsState, RpsView, Throw } from "./games/rps";
export { whot, whotNaija, whotRulesSchema } from "./games/whot";
export type { Shape, WhotAction, WhotRules, WhotState, WhotView } from "./games/whot";
export { ludo, ludoNaija, ludoRulesSchema } from "./games/ludo";
export type { Colour, LudoAction, LudoRules, LudoState, LudoView } from "./games/ludo";
export { snakes, snakesNaija, snakesRulesSchema, BOARDS, BOARD_IDS } from "./games/snakes";
export type {
  Board,
  BoardId,
  SnakesAction,
  SnakesRules,
  SnakesState,
  SnakesView,
} from "./games/snakes";
export { chess, chessNaija, chessRulesSchema } from "./games/chess";
export type { ChessAction, ChessRules, ChessState, ChessView, Side } from "./games/chess";
export { draughts, draughtsNaija, draughtsEnglish, draughtsRulesSchema } from "./games/draughts";
export type {
  Colour as DraughtsColour,
  DraughtsAction,
  DraughtsRules,
  DraughtsState,
  DraughtsView,
} from "./games/draughts";
export { plots, plotsNaija, plotsParty, plotsRulesSchema } from "./games/plots";
export type { PlotsAction, PlotsRules, PlotsState, PlotsView } from "./games/plots";
export { createFootballGame, footballNaija, footballRulesSchema } from "./games/football";
export type {
  FootballAction,
  FootballDataset,
  FootballPlayer,
  FootballRules,
  FootballState,
  FootballView,
} from "./games/football";
export {
  createSabiGame,
  sabiBlitz,
  sabiChain,
  sabiKnockout,
  sabiNaija,
  sabiNaijaCulture,
  sabiRulesSchema,
} from "./games/sabi";
export type {
  SabiAction,
  SabiQuestionItem,
  SabiQuestionMeta,
  SabiRules,
  SabiState,
  SabiView,
} from "./games/sabi";
export {
  jackpot,
  jackpotChaos,
  jackpotKemps,
  jackpotNaija,
  jackpotQuick,
  jackpotRulesSchema,
} from "./games/jackpot";
export type { JackpotAction, JackpotRules, JackpotState, JackpotView } from "./games/jackpot";
export {
  banterText,
  SCUM_BANTER,
  SCUM_BANTER_IDS,
  SCUM_DECREES,
  scum,
  scumChaos,
  scumDaifugo,
  scumNaija,
  scumQuick,
  scumRulesSchema,
} from "./games/scum";
export type {
  ScumAction,
  ScumBanterId,
  ScumDecree,
  ScumRules,
  ScumState,
  ScumView,
} from "./games/scum";
export {
  bingo,
  BINGO_BANTER,
  BINGO_BANTER_IDS,
  bingoBanterText,
  bingoChaos,
  bingoMarathon,
  bingoNaija,
  bingoQuick,
  bingoRulesSchema,
} from "./games/bingo";
export type { BingoAction, BingoBanterId, BingoRules, BingoState, BingoView } from "./games/bingo";
export {
  formatMoleClue,
  getMoleMap,
  MOLE_AVATARS,
  MOLE_MAP_IDS,
  MOLE_MAPS,
  mole,
  moleChaos,
  moleDetective,
  moleNaija,
  moleQuick,
  moleRulesSchema,
  ROLE_INFO,
} from "./games/mole";
export type { MoleAction, MoleMapId, MoleRole, MoleRules, MoleState, MoleView } from "./games/mole";

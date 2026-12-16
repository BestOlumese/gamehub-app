// Browser-safe Sabi exports (zero zod, zero full question bank).
export { maskAnswer } from "./matcher";
export {
  basePointsFor,
  sabiBlitz,
  sabiChain,
  sabiKnockout,
  sabiNaija,
  sabiNaijaCulture,
  streakMultiplier,
} from "./rules";
export { SABI_LIFELINES } from "./types";
export type {
  SabiAction,
  SabiAnswerMode,
  SabiAutocorrect,
  SabiCategoryPick,
  SabiCustomQuestion,
  SabiDifficulty,
  SabiGuessLog,
  SabiLifeline,
  SabiMode,
  SabiPhase,
  SabiPublicQuestion,
  SabiQuestionItem,
  SabiQuestionKind,
  SabiQuestionMeta,
  SabiReveal,
  SabiRules,
  SabiSeatOutcome,
  SabiSeatStats,
  SabiState,
  SabiView,
} from "./types";

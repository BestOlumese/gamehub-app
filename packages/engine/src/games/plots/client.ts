// Browser-safe entry for Naija Plots (no zod): board, cards, rules, checks, net worth.
export * from "./board";
export * from "./cards";
export * from "./core";
export { plotsNaija, plotsParty, type PlotsRules } from "./rules";
export type {
  Auction,
  Bundle,
  Debt,
  FreePass,
  FreePassGrant,
  Offer,
  PlotsAction,
  PlotsState,
  PlotsView,
} from "./state";

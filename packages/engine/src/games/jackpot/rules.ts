import type { JackpotRules } from "./types";

/** Naija Standard: Whot Shapes, 5-Card Clockwise Relay, 7 letters (J-A-C-K-P-O-T), All 3 signal types. */
export const jackpotNaija: JackpotRules = {
  turnSeconds: 10,
  deck: "whot",
  passMode: "relay",
  targetScore: 7,
  signalPool: "all",
  customWord: true,
  idleFidgets: true,
  fakeSignSlot: true,
  doubleJackpot: true,
  wildWhot: 0,
  noPassBack: false,
  alternateDirection: false,
  huddleFrequency: "caught",
  suspectMode: "exact_seat",
  strictSignalOnly: false,
  suspectLimit: 2,
  wrongSuspectCooldown: 5,
  correctSuspect: "caller_plus",
  wrongSuspect: "caller_minus",
  falseJackpot: "caller_minus",
  winOnJackpotOnly: false,
  selfJackpot: false,
  randomPairs: false,
  shuffleOnRematch: false,
};

/** Quick Street: 4-point sprint, Simultaneous 1-2-3 Pass, 8 s clock. */
export const jackpotQuick: JackpotRules = {
  ...jackpotNaija,
  turnSeconds: 8,
  passMode: "simultaneous",
  targetScore: 4,
};

/** Kemps Center: Standard 52 Playing Card Ranks, Center 4 Face-Up Swap + Flush. */
export const jackpotKemps: JackpotRules = {
  ...jackpotNaija,
  deck: "classic",
  passMode: "center_swap",
  turnSeconds: 10,
  targetScore: 7,
};

/** Boarding School Chaos: Wild Whot 20s, No Pass-Back, Reverse Direction every round, Win on Jackpot Only, Huddle every round! */
export const jackpotChaos: JackpotRules = {
  ...jackpotNaija,
  wildWhot: 2,
  noPassBack: true,
  alternateDirection: true,
  huddleFrequency: "every_round",
  winOnJackpotOnly: true,
  strictSignalOnly: false,
  suspectLimit: 1,
  wrongSuspectCooldown: -1,
};

// Client-safe game names and rule summaries (no zod: imports the light engine entries).
import type { GameSlug } from "@gamehub/engine";
import type { FirstPlayer } from "@gamehub/protocol";
import type { RpsRules } from "@gamehub/engine/rps";
import type { TttRules } from "@gamehub/engine/tictactoe";
import { ludoNaija, type LudoRules } from "@gamehub/engine/ludo";
import { chessNaija, timeLabel, type ChessRules } from "@gamehub/engine/chess";
import { draughtsNaija, effective, type DraughtsRules } from "@gamehub/engine/draughts";
import { naira, plotsNaija, plotsParty, type PlotsRules } from "@gamehub/engine/plots";
import { footballNaija, type FootballRules } from "@gamehub/engine/football";
import {
  jackpotChaos,
  jackpotKemps,
  jackpotNaija,
  jackpotQuick,
  type JackpotRules,
} from "@gamehub/engine/jackpot";
import { scumChaos, scumDaifugo, scumNaija, scumQuick, type ScumRules } from "@gamehub/engine/scum";
import {
  bingoChaos,
  bingoMarathon,
  bingoNaija,
  bingoQuick,
  type BingoRules,
} from "@gamehub/engine/bingo";
import {
  getMoleMap,
  moleChaos,
  moleDetective,
  moleNaija,
  moleQuick,
  type MoleRules,
} from "@gamehub/engine/mole";
import { sabiNaija, type SabiRules } from "@gamehub/engine/sabi";
import { BOARDS, snakesNaija, type SnakesRules } from "@gamehub/engine/snakes";
import { whotNaija, type WhotRules } from "@gamehub/engine/whot";

export const GAME_NAMES: Record<GameSlug, string> = {
  whot: "Whot",
  ludo: "Ludo",
  snakes: "Snakes & Ladders",
  tictactoe: "Tic-tac-toe",
  rps: "Rock Paper Scissors",
  chess: "Chess",
  draughts: "Draft",
  plots: "Naija Plots",
  football: "Football Draft",
  sabi: "Sabi",
  jackpot: "Jackpot",
  scum: "Master & Scum",
  bingo: "Bingo",
  mole: "The Mole",
};

/** Seats each game allows (matches the engines' min/maxPlayers; checked in games.test.ts). */
export const PLAYER_RANGE: Record<GameSlug, readonly [number, number]> = {
  whot: [2, 8],
  ludo: [2, 4],
  snakes: [2, 8],
  tictactoe: [2, 2],
  rps: [2, 8],
  chess: [2, 2],
  draughts: [2, 2],
  plots: [2, 8],
  football: [1, 8],
  sabi: [2, 8],
  jackpot: [4, 8],
  scum: [3, 8],
  bingo: [2, 8],
  mole: [4, 8],
};

/** Valid seat counts for a game (Jackpot is pairs-only: 4, 6, or 8). */
export function playerCountsFor(game: GameSlug): number[] {
  if (game === "jackpot") return [4, 6, 8];
  const [min, max] = PLAYER_RANGE[game];
  return Array.from({ length: max - min + 1 }, (_, k) => min + k);
}

/** RPS, Football Draft, and The Mole act together, so nobody "goes first". */
export const hasFirstPlayer = (game: GameSlug) =>
  game !== "rps" && game !== "football" && game !== "mole";

/** `whiteHint`: the same choice in chess, where going first means playing White. */
export const FIRST_PLAYER: Record<
  FirstPlayer,
  { label: string; hint: string; whiteHint: string; short: string }
> = {
  random: {
    label: "Random",
    hint: "A random player starts each game.",
    whiteHint: "A random player gets White each game.",
    short: "Random",
  },
  rotate: {
    label: "Turns",
    hint: "The start moves one seat along each game, so everyone gets a go.",
    whiteHint: "Colours swap every game.",
    short: "Takes turns",
  },
  lastWinner: {
    label: "Winner",
    hint: "Whoever won the last game starts. The first game is random.",
    whiteHint: "Whoever won the last game plays White. The first game is random.",
    short: "Last winner",
  },
  seat1: {
    label: "Seat 1",
    hint: "The player in seat 1 always starts.",
    whiteHint: "The player in seat 1 always plays White.",
    short: "Seat 1",
  },
};

export const describeTttRules = (r: TttRules) =>
  `Best of ${r.bestOf} · ${r.turnSeconds} s turns · ${r.alternateStarter ? "starter swaps each round" : "same starter every round"}`;

export const describeRpsRules = (r: RpsRules) =>
  `${r.bestOf === 1 ? "One throw" : `Best of ${r.bestOf}`} per match · ${r.turnSeconds} s to throw`;

/** Rules that differ from Naija Standard, in plain words. */
export function whotRuleChanges(r: WhotRules): string[] {
  const n = whotNaija;
  const out: string[] = [];
  const off: Array<[keyof WhotRules, string]> = [
    ["holdOn", "Hold on"],
    ["pickTwo", "Pick 2"],
    ["pickThree", "Pick 3"],
    ["suspension", "Suspension"],
    ["generalMarket", "General market"],
  ];
  const offNames = off.filter(([k]) => !r[k]).map(([, label]) => label);
  if (offNames.length) out.push(`No ${offNames.join(", ")}`);
  if (r.stackPenalties !== n.stackPenalties)
    out.push(r.stackPenalties ? "Penalties stack" : "No defending penalties");
  if (r.crossStack && r.stackPenalties) out.push("2s and 5s mix");
  if (r.whotBlocksPick) out.push("Whot blocks picks");
  if (r.decking !== "off" && r.noWhotAfterAction) out.push("No Whot after an action card");
  if (r.mustDeclareLastCard !== n.mustDeclareLastCard) out.push("No need to say Last card");
  else if (r.mustDeclareLastCard && r.lastCardPenalty !== n.lastCardPenalty)
    out.push(`Forget Last card: pick ${r.lastCardPenalty}`);
  if (r.checkUpRequired) out.push("Say Check up to win");
  if (!r.canFinishOnSpecial) out.push("Can't finish on a special card");
  if (r.marketExhausted === "reshuffle") out.push("Reshuffle when the market runs out");
  if (r.firstCardEffect === "apply") out.push("First card counts");
  if (r.multiWinner === "playOn") out.push("Play on for every place");
  const deck = r.decking ?? "off"; // rules saved before decking existed
  if (deck !== "off")
    out.push(
      deck === "number"
        ? "Decking: same number"
        : deck === "numberOrShape"
          ? "Decking: same number or shape"
          : "Decking: chain",
    );
  return out;
}

export const describeWhotRules = (r: WhotRules) =>
  [
    `${r.handSize} cards each`,
    `${r.turnSeconds} s turns`,
    ...(whotRuleChanges(r).length ? whotRuleChanges(r) : ["Naija Standard"]),
  ].join(" · ");

/** Ludo rules that differ from Naija Standard, in plain words. */
export function ludoRuleChanges(r: LudoRules): string[] {
  const n = ludoNaija;
  const out: string[] = [];
  if (!r.needSixToLeaveYard) out.push("Any roll comes out");
  if (!r.sixRollsAgain) out.push("No extra roll on 6");
  if (r.maxConsecutiveSixes !== n.maxConsecutiveSixes)
    out.push(
      r.maxConsecutiveSixes ? `${r.maxConsecutiveSixes} sixes end your turn` : "No limit on sixes",
    );
  if (!r.captureSendsHome) out.push("No capturing");
  else if (!r.captureGivesBonusRoll) out.push("No roll for a capture");
  if (!r.safeSquares) out.push("No safe squares");
  if (r.blockades) out.push("Blockades");
  if (!r.exactRollToFinish) out.push("Overshoot home allowed");
  if (!r.homeGivesBonusRoll) out.push("No roll for getting home");
  if (!r.autoMoveSingle) out.push("No auto-move");
  if (r.endMode === "firstFinisherEnds") out.push("Ends when the first player is home");
  return out;
}

export const describeLudoRules = (r: LudoRules) =>
  [
    `${r.turnSeconds} s turns`,
    ...(ludoRuleChanges(r).length ? ludoRuleChanges(r) : ["Naija Standard"]),
  ].join(" · ");

/** Snakes & Ladders rules that differ from Naija Standard, in plain words. */
export function snakesRuleChanges(r: SnakesRules): string[] {
  const n = snakesNaija;
  const out: string[] = [];
  if (!r.sixRollsAgain) out.push("No extra roll on 6");
  else if (r.maxConsecutiveSixes !== n.maxConsecutiveSixes)
    out.push(
      r.maxConsecutiveSixes ? `${r.maxConsecutiveSixes} sixes end your turn` : "No limit on sixes",
    );
  if (r.needSixToStart) out.push("Need a 6 to start");
  if (r.bump) out.push("Bump");
  if (!r.exactRollToFinish) out.push("Overshoot 100 allowed");
  if (r.firstFinisherEnds) out.push("Ends when the first player reaches 100");
  if (r.autoRoll) out.push("Auto roll");
  return out;
}

export const describeSnakesRules = (r: SnakesRules) =>
  [
    `${BOARDS[r.board].name} board`,
    `${r.turnSeconds} s turns`,
    ...(snakesRuleChanges(r).length ? snakesRuleChanges(r) : ["Naija Standard"]),
  ].join(" · ");

/** Chess rules that differ from Naija Standard, in plain words. */
export function chessRuleChanges(r: ChessRules): string[] {
  const out: string[] = [];
  if (!r.takebacks) out.push("No takebacks");
  if (!r.premoves) out.push("No premoves");
  if (r.drawClaims === "claim") out.push("Draws by repetition are claimed");
  if (!r.timeControl && r.moveLimitSeconds !== chessNaija.moveLimitSeconds)
    out.push(`${r.moveLimitSeconds / 60} min a move`);
  return out;
}

export const describeChessRules = (r: ChessRules) =>
  [
    timeLabel(r.timeControl),
    ...(chessRuleChanges(r).length ? chessRuleChanges(r) : ["Naija Standard"]),
  ].join(" · ");

/** Draft colours: light seeds are red bottle caps, dark ones green (decided with Best, Oct 2026). */
export const DRAUGHTS_COLOUR = { light: "Red", dark: "Green" } as const;

export const draughtsVariantName = (r: Pick<DraughtsRules, "variant">) =>
  r.variant === "naija10" ? "Naija draft 10×10" : "English checkers 8×8";

/** Draft rules that differ from Naija Standard (or, for English checkers, from its own rules). */
export function draughtsRuleChanges(rules: DraughtsRules): string[] {
  const r = effective(rules);
  const n = draughtsNaija;
  const out: string[] = [];
  if (r.variant === "naija10") {
    if (r.captureRule === "majority") out.push("Take the most");
    if (!r.menCaptureBackward) out.push("Men take forward only");
    if (!r.flyingKings) out.push("Short kings");
    if (r.orientation === "fmjd") out.push("FMJD board");
    if (r.firstMove !== "random") out.push(`${DRAUGHTS_COLOUR[r.firstMove]} moves first`);
  }
  if (r.missedCapture === "huff") out.push("Huffing");
  if (r.drawRules === "none") out.push("No move-count draws");
  if (!r.takebacks) out.push("No takebacks");
  if (!r.timeControl && r.moveLimitSeconds !== n.moveLimitSeconds)
    out.push(`${r.moveLimitSeconds / 60} min a move`);
  return out;
}

export const describeDraughtsRules = (r: DraughtsRules) =>
  [
    draughtsVariantName(r),
    timeLabel(r.timeControl),
    ...(draughtsRuleChanges(r).length
      ? draughtsRuleChanges(r)
      : r.variant === "naija10"
        ? ["Naija Standard"]
        : []),
  ].join(" · ");

/** Naija Plots rules that differ from Naija Standard, in plain words. */
export function plotsRuleChanges(r: PlotsRules): string[] {
  const n = plotsNaija;
  const out: string[] = [];
  if (r.startCash !== n.startCash) out.push(`Start with ${naira(r.startCash)}`);
  if (r.salary !== n.salary) out.push(`Salary ${naira(r.salary)}`);
  if (!r.auctions) out.push("No auctions");
  if (!r.trading) out.push("No trading");
  if (!r.doublesRollAgain) out.push("No extra roll on doubles");
  if (!r.threeDoublesToPolice) out.push("Three doubles are fine");
  if (!r.evenBuilding) out.push("Build in any order");
  if (r.buildOnLanding) out.push("Build only where you land");
  if (r.bankruptTo === "bank") out.push("Bankrupt plots go to the bank");
  if (!r.rentWhileDetained) out.push("No rent at the Police Post");
  if (r.owambeJackpot) out.push("Owambe jackpot");
  if (r.doubleSalaryOnExactLanding) out.push("Double salary on Payday");
  if (r.cityBoom === false) out.push("No city booms");
  if (r.cityBoss === false) out.push("No City Boss bonus");
  if (r.freePassTrades === false) out.push("No free-pass trades");
  if (r.transportExpress === false) out.push("No Transport Express");
  if (r.quickStart) out.push("Quick start");
  if (r.ajoPot) out.push("Ajo pot");
  if (r.buyoutChallenge) out.push("Buyout challenges");
  if (r.auctionEveryPlot) out.push("Auction every plot");
  return out;
}

export const describePlotsRules = (r: PlotsRules) => {
  const isParty = JSON.stringify({ ...plotsNaija, ...r }) === JSON.stringify(plotsParty);
  const changes = plotsRuleChanges(r);
  return [
    r.mode === "timed" ? `Timed, ${r.timedMinutes} min` : "Last one standing",
    `${r.turnSeconds} s actions`,
    ...(isParty ? ["Naija Party"] : changes.length ? changes : ["Naija Standard"]),
  ].join(" · ");
};

const MODE_NAME: Record<FootballRules["mode"], string> = {
  auto: "Format by players",
  h2h_single: "Single match",
  h2h_bo3: "Best of 3",
  league: "Mini league",
  knockout: "Knockout",
  solo: "Solo run",
};

const halfLength = (sec: number) =>
  sec < 60
    ? `${sec} s`
    : sec % 60
      ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`
      : `${sec / 60} min`;

/** Football Draft rules in plain words. */
export const describeFootballRules = (r: FootballRules) =>
  [
    MODE_NAME[r.mode],
    `${r.draftLuck[0]?.toUpperCase()}${r.draftLuck.slice(1)} draft`,
    r.chemistry ? "Chemistry on" : "No chemistry",
    `${r.turnSeconds} s picks`,
    `${halfLength(r.playbackSecondsPerHalf)} halves`,
    ...(r.highlights ? ["Highlights"] : []),
    ...(r.subsPerMatch !== footballNaija.subsPerMatch ? [`${r.subsPerMatch} subs`] : []),
  ].join(" · ");

const SABI_MODE_LABEL: Record<SabiRules["mode"], string> = {
  hot_seat: "Hot Seat",
  blitz: "All-Play Blitz",
  elimination: "Last One Standing",
  chain: "Pass the Mic",
};

/** Sabi rules in plain words. */
export function describeSabiRules(raw: SabiRules): string {
  const r = { ...sabiNaija, ...raw };
  const topics =
    r.niches.includes("all") || r.niches.length === 0
      ? "All Knowledge"
      : `${r.niches.length} ${r.niches.length === 1 ? "niche" : "niches"}`;
  const parts = [
    SABI_MODE_LABEL[r.mode],
    r.mode === "elimination" || r.mode === "chain" ? `${r.lives} lives` : `${r.rounds} rounds`,
    `${r.turnSeconds} s`,
    r.answerMode === "choice" ? "4 choices" : r.answerMode === "mixed" ? "Mixed" : "Typed",
    topics,
  ];
  if (r.customQuestions?.length) parts.push(`+${r.customQuestions.length} custom`);
  return parts.join(" · ");
}

const JACKPOT_PASS_LABEL: Record<JackpotRules["passMode"], string> = {
  relay: "5-card relay",
  simultaneous: "1-2-3 pass",
  center_swap: "Center 4 swap",
};

/** Jackpot rules that differ from Naija Standard, in plain words. */
export function jackpotRuleChanges(raw: JackpotRules): string[] {
  const r = { ...jackpotNaija, ...raw };
  const n = jackpotNaija;
  const out: string[] = [];
  if (r.deck !== n.deck) out.push("Classic 52 cards");
  if (r.passMode !== n.passMode) out.push(JACKPOT_PASS_LABEL[r.passMode]);
  if (r.wildWhot !== n.wildWhot)
    out.push(`${r.wildWhot} wild ${r.wildWhot === 1 ? "card" : "cards"}`);
  if (r.noPassBack) out.push("No pass-back");
  if (r.alternateDirection) out.push("Alternating direction");
  if (r.signalPool !== n.signalPool) {
    out.push(r.signalPool === "tells_banter" ? "Avatar tells + banter" : "Avatar tells only");
  }
  if (!r.customWord) out.push("No custom code words");
  if (!r.fakeSignSlot) out.push("No bait sign slot");
  if (!r.idleFidgets) out.push("No idle fidgets");
  if (r.huddleFrequency !== n.huddleFrequency) {
    out.push(
      r.huddleFrequency === "every_round"
        ? "Huddle every round"
        : r.huddleFrequency === "every_two"
          ? "Huddle every 2 rounds"
          : "Sign locked all match",
    );
  }
  if (r.suspectMode !== n.suspectMode) out.push("Suspect whole pair");
  if (r.strictSignalOnly) out.push("Strict signal-only suspect");
  if (r.suspectLimit !== n.suspectLimit)
    out.push(r.suspectLimit === 0 ? "Unlimited suspects" : `${r.suspectLimit} suspect/round`);
  if (r.correctSuspect !== n.correctSuspect)
    out.push(r.correctSuspect === "caught_minus" ? "Caught loses 1" : "Catch cuts hand");
  if (r.wrongSuspect !== n.wrongSuspect)
    out.push(
      r.wrongSuspect === "accused_plus"
        ? "Wrong suspect: rival +1"
        : "Wrong suspect: round lockout",
    );
  if (r.falseJackpot !== n.falseJackpot) out.push("False Jackpot: rivals +1");
  if (!r.doubleJackpot) out.push("No Double Jackpot");
  if (r.winOnJackpotOnly) out.push("Win on Jackpot only");
  if (r.selfJackpot) out.push("Self-Jackpot allowed");
  if (r.randomPairs) out.push("Random pairs");
  if (r.shuffleOnRematch) out.push("Shuffle on rematch");
  return out;
}

export function describeJackpotRules(raw: JackpotRules): string {
  const r = { ...jackpotNaija, ...raw };
  const s = JSON.stringify(r);
  const preset =
    s === JSON.stringify(jackpotNaija)
      ? "Naija Standard"
      : s === JSON.stringify(jackpotQuick)
        ? "Quick Street"
        : s === JSON.stringify(jackpotKemps)
          ? "Kemps Center"
          : s === JSON.stringify(jackpotChaos)
            ? "Boarding School Chaos"
            : null;
  const target = r.targetScore === 7 ? "J-A-C-K-P-O-T (7)" : `First to ${r.targetScore}`;
  const changes = jackpotRuleChanges(r);
  return [
    target,
    `${r.turnSeconds} s clock`,
    ...(preset ? [preset] : changes.length ? changes.slice(0, 4) : ["Naija Standard"]),
  ].join(" · ");
}

/** Master & Scum rules that differ from Naija Standard, in plain words. */
export function scumRuleChanges(raw: ScumRules): string[] {
  const r = { ...scumNaija, ...raw };
  const n = scumNaija;
  const out: string[] = [];
  if (r.titlePack !== n.titlePack)
    out.push(r.titlePack === "classic" ? "President titles" : "Naija Street titles");
  if (r.decks !== n.decks) out.push(r.decks === 1 ? "1 deck" : "2 decks");
  if (r.jokers > 0) out.push("+2 Jokers");
  if (r.taxLevel !== n.taxLevel)
    out.push(
      r.taxLevel === "off"
        ? "No card tax"
        : r.taxLevel === "light"
          ? "1-card tax"
          : "Master/Scum tax only",
    );
  if (r.swapMode === "auto") out.push("Auto-swap");
  if (r.firstHandLead === "random") out.push("Random Hand 1 lead");
  if (r.subsequentLead === "master") out.push("Master leads");
  if (r.passMode === "soft") out.push("Soft pass");
  if (!r.twosBurn) out.push("2s don't auto-burn");
  if (r.revolution) out.push("Revolution");
  if (r.fourKindBomb) out.push("4-of-a-Kind Bomb");
  if (r.eightClear) out.push("8-Clear");
  if (r.noPowerFinish) out.push("No power finish");
  if (r.superTwo) out.push("Super 2");
  if (r.equalRankRule !== "off")
    out.push(r.equalRankRule === "skip" ? "Equal rank skips" : "Equal rank skip + 4-burn");
  if (r.suitLock) out.push("Suit Lock");
  if (r.mastersDecree) out.push("Master's Decree");
  if (!r.hostelFlair) out.push("Minimal table");
  return out;
}

export function describeScumRules(raw: ScumRules): string {
  const r = { ...scumNaija, ...raw };
  const s = JSON.stringify(r);
  const preset =
    s === JSON.stringify(scumNaija)
      ? "Naija Standard"
      : s === JSON.stringify(scumChaos)
        ? "Hostel Chaos"
        : s === JSON.stringify(scumQuick)
          ? "Quick 3-Hand"
          : s === JSON.stringify(scumDaifugo)
            ? "Daifugō Pro"
            : null;
  const format =
    r.matchMode === "points" ? `${r.hands} hands (points)` : `First to ${r.masterTarget} Masters`;
  const changes = scumRuleChanges(r);
  return [
    format,
    `${r.turnSeconds} s turns`,
    ...(preset ? [preset] : changes.length ? changes.slice(0, 4) : ["Naija Standard"]),
  ].join(" · ");
}

/** Bingo rules that differ from Naija Standard, in plain words. */
export function bingoRuleChanges(raw: BingoRules): string[] {
  const r = { ...bingoNaija, ...raw };
  const n = bingoNaija;
  const out: string[] = [];
  if (r.freeCenter && r.gridSize % 2 === 1) out.push("Free center ★");
  if (r.diagonalRequired) out.push("Diagonal required");
  if (r.prepMode === "instant") out.push("Instant auto-deal");
  else if (r.prepMode === "blank") out.push("Blank sheet prep");
  if (r.callMode === "random_caller") out.push(`Random caller (${r.callerSeconds} s)`);
  if (r.shoutMode === "auto") out.push("Instant auto-win");
  else if (r.shoutMode === "reflex") out.push("Reflex shout race");
  if (r.tieBreaker === "lines_shared") out.push("Shared ties");
  else if (r.tieBreaker === "sudden_death") out.push("Sudden-death ties");
  else if (r.tieBreaker === "shout_race") out.push("First-shout ties");
  if (r.visibility === "blind") out.push("Blind sheets");
  if (r.doubleStrikeBonus) out.push("Double strike = call again");
  if (r.reverseOnDouble) out.push("Reverse on double");
  if (r.matchMode !== n.matchMode) {
    out.push(
      r.matchMode === "bo3"
        ? "Best of 3"
        : r.matchMode === "first_to_3"
          ? "First to 3"
          : "5-win B-I-N-G-O series",
    );
  }
  if (!r.banter) out.push("No banter");
  return out;
}

export function describeBingoRules(raw: BingoRules): string {
  const r = { ...bingoNaija, ...raw };
  const s = JSON.stringify(r);
  const preset =
    s === JSON.stringify(bingoNaija)
      ? "Naija Standard"
      : s === JSON.stringify(bingoQuick)
        ? "Quick 4×4 Blitz"
        : s === JSON.stringify(bingoChaos)
          ? "Classroom Chaos"
          : s === JSON.stringify(bingoMarathon)
            ? "Big Book 6×6"
            : null;
  const goal = r.targetLines === "full_house" ? "Full House" : `${r.targetLines} lines`;
  const clock =
    r.callMode === "random_caller" ? `${r.callerSeconds} s bell` : `${r.turnSeconds} s calls`;
  const changes = bingoRuleChanges(r);
  return [
    `${r.gridSize}×${r.gridSize}`,
    goal,
    clock,
    ...(preset ? [preset] : changes.length ? changes.slice(0, 4) : ["Naija Standard"]),
  ].join(" · ");
}

/** The Mole rules that differ from Naija Standard, in plain words. */
export function moleRuleChanges(raw: MoleRules): string[] {
  const r = { ...moleNaija, ...raw };
  const n = moleNaija;
  const out: string[] = [];
  if (r.moveMode === "simultaneous") out.push("10 s simultaneous rounds");
  if (r.moles !== "auto") out.push(`${r.moles} ${r.moles === 1 ? "Mole" : "Moles"}`);
  if (r.tasksPerResident !== n.tasksPerResident) out.push(`${r.tasksPerResident} tasks`);
  if (r.taskStyle === "hold") out.push("3 s hold tasks");
  else if (r.taskStyle === "instant") out.push("1-tap tasks");
  if (!r.visualTasks) out.push("No visual tasks");
  if (r.killCooldownSeconds !== n.killCooldownSeconds)
    out.push(`${r.killCooldownSeconds} s knock-out cd`);
  if (!r.confirmEjects) out.push("Hidden ejections");
  if (r.anonymousVotes) out.push("Anonymous votes");
  if (r.chatMode === "always") out.push("Chat always on");
  else if (r.chatMode === "clues_only") out.push("Quick clues only");
  const roles = [
    r.roleWatchman && "Watchman",
    r.roleAmebo && "Amebo",
    r.roleGuard && "Guard",
    r.roleCruise && "Cruise",
  ].filter(Boolean);
  if (roles.length) out.push(roles.join(" + "));
  return out;
}

export function describeMoleRules(raw: MoleRules): string {
  const r = { ...moleNaija, ...raw };
  const s = JSON.stringify(r);
  const preset =
    s === JSON.stringify(moleNaija)
      ? "Naija Standard"
      : s === JSON.stringify(moleChaos)
        ? "Hostel Chaos"
        : s === JSON.stringify(moleQuick)
          ? "Quick Blitz"
          : s === JSON.stringify(moleDetective)
            ? "Detective Manor"
            : null;
  const mapName = getMoleMap(r.map).name;
  const changes = moleRuleChanges(r);
  return [
    mapName,
    r.moveMode === "live" ? "Live walk" : "10 s rounds",
    ...(preset ? [preset] : changes.length ? changes.slice(0, 4) : ["Naija Standard"]),
  ].join(" · ");
}

export function describeRules(game: GameSlug, rules: unknown): string {
  if (game === "tictactoe") return describeTttRules(rules as TttRules);
  if (game === "rps") return describeRpsRules(rules as RpsRules);
  if (game === "whot") return describeWhotRules(rules as WhotRules);
  if (game === "ludo") return describeLudoRules(rules as LudoRules);
  if (game === "snakes") return describeSnakesRules(rules as SnakesRules);
  if (game === "chess") return describeChessRules(rules as ChessRules);
  if (game === "draughts") return describeDraughtsRules(rules as DraughtsRules);
  if (game === "plots") return describePlotsRules(rules as PlotsRules);
  if (game === "football")
    return describeFootballRules({ ...footballNaija, ...(rules as FootballRules) });
  if (game === "sabi") return describeSabiRules(rules as SabiRules);
  if (game === "jackpot") return describeJackpotRules(rules as JackpotRules);
  if (game === "scum") return describeScumRules(rules as ScumRules);
  if (game === "bingo") return describeBingoRules(rules as BingoRules);
  if (game === "mole") return describeMoleRules(rules as MoleRules);
  return "";
}

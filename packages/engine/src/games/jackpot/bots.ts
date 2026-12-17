import type { BotLevel, Rng, SeatIndex } from "../../types";
import { cardGroup, handProgress, hasFourOfAKind, isWildCard } from "./deck";
import { allowedBuiltInSignals, partnerOf, teamOf } from "./signals";
import type {
  JackpotAction,
  JackpotBuiltInSignalId,
  JackpotRules,
  JackpotSignalId,
  JackpotState,
} from "./types";

function canTeamSuspect(s: JackpotState, team: number, rules: JackpotRules, now: number): boolean {
  if (s.suspectRoundLocked[team]) return false;
  const until = s.suspectLockedUntil[team];
  if (until !== null && until !== undefined && until > now) return false;
  if (rules.suspectLimit > 0 && (s.suspectsUsed[team] ?? 0) >= rules.suspectLimit) return false;
  return true;
}

function pickCardToPass(hand: readonly string[], blocked: string | null): string {
  const candidates = blocked && hand.length > 1 ? hand.filter((c) => c !== blocked) : [...hand];
  const { group: keepGroup } = handProgress(hand);
  // Never pass a wild card unless forced, and prefer passing cards outside our dominant group.
  const scored = candidates.map((card) => {
    const wild = isWildCard(card) ? 100 : 0;
    const grp = cardGroup(card);
    const same = grp === keepGroup ? 50 : 0;
    const freq = hand.filter((x) => cardGroup(x) === grp).length * 10;
    return { card, score: wild + same + freq };
  });
  scored.sort((a, b) => a.score - b.score);
  return scored[0]?.card ?? candidates[0] ?? hand[0] ?? "";
}

function partnerSignaledReal(s: JackpotState, seat: SeatIndex, team: number): boolean {
  const partner = partnerOf(seat, s.players);
  const plan = s.teamSigns[team];
  if (!plan) return false;
  // Check the partner's last 2 tells this round (ignoring our agreed fake/bait sign!).
  const partnerTells = s.recentTells.filter((t) => t.seat === partner).slice(-2);
  return partnerTells.some((t) => {
    if (plan.fakeSign && t.signal === plan.fakeSign) return false;
    if (plan.realSign === "custom") {
      if (t.signal !== "custom" || !plan.customWord || !t.text) return false;
      return t.text.toLowerCase().includes(plan.customWord.toLowerCase());
    }
    return t.signal === plan.realSign;
  });
}

function findSuspiciousOpponent(
  s: JackpotState,
  seat: SeatIndex,
  myTeam: number,
  level: BotLevel,
  rules: JackpotRules,
): SeatIndex | null {
  if (level === "easy") return null;
  if (!canTeamSuspect(s, myTeam, rules, s.phaseStartedAt + 999_999)) return null;
  const threshold = level === "hard" ? 1 : 2;
  // Look ONLY at public recent tells & public past winning tells — never peek at hidden hands!
  const recent = s.recentTells.slice(-6);
  for (let i = recent.length - 1; i >= 0; i--) {
    const tell = recent[i];
    if (!tell) continue;
    const oppTeam = teamOf(tell.seat, s.players);
    if (oppTeam === myTeam) continue;
    const matches = s.observedWins.filter(
      (w) => w.team === oppTeam && w.signals.includes(tell.signal),
    ).length;
    if (matches >= threshold) {
      return tell.seat;
    }
  }
  return null;
}

/**
 * Pure, strictly non-cheating bot reply when NOT on turn (e.g. right after a human partner
 * triggers the team's agreed secret sign, or an opponent repeats a publicly learned sign).
 */
export function jackpotBotReply(
  s: JackpotState,
  seat: SeatIndex,
  rules: JackpotRules,
): JackpotAction | null {
  if (s.phase !== "play" || s.places) return null;
  const myTeam = teamOf(seat, s.players);
  const myHand = s.hands[seat] ?? [];

  // 1. Partner triggered our agreed secret sign → call Jackpot!
  if (partnerSignaledReal(s, seat, myTeam)) {
    const isDouble = rules.doubleJackpot && hasFourOfAKind(myHand);
    return { type: "call_jackpot", double: isDouble || undefined };
  }

  // 2. I hold 4-of-a-kind and haven't signaled my partner yet → trigger our agreed sign!
  if (hasFourOfAKind(myHand)) {
    const plan = s.teamSigns[myTeam];
    if (plan) {
      const myLast = [...s.recentTells].reverse().find((t) => t.seat === seat);
      if (!myLast || myLast.signal !== plan.realSign) {
        return {
          type: "signal",
          signal: plan.realSign,
          text: plan.realSign === "custom" ? (plan.customWord ?? undefined) : undefined,
        };
      }
    }
  }

  return null;
}

/** Pure, strictly non-cheating Jackpot bot decision (reads ONLY own hand, own team sign, & public tells). */
export function jackpotBotAction(
  s: JackpotState,
  seat: SeatIndex,
  rules: JackpotRules,
  level: BotLevel,
  rng: Rng,
): JackpotAction {
  const myTeam = teamOf(seat, s.players);
  const myHand = s.hands[seat] ?? [];
  const plan = s.teamSigns[myTeam];

  if (s.phase === "huddle") {
    if (plan && plan.proposedBy === null) {
      const pool = allowedBuiltInSignals(rules.signalPool);
      const pick = pool[rng.int(pool.length)]?.id ?? "wink";
      const fakePool = pool.filter((x) => x.id !== pick);
      const fake: JackpotBuiltInSignalId | null =
        rules.fakeSignSlot && fakePool.length > 0
          ? (fakePool[rng.int(fakePool.length)]?.id ?? null)
          : null;
      return { type: "set_huddle", realSign: pick, fakeSign: fake };
    }
    return { type: "lock_huddle" };
  }

  // Play phase:
  // 1. Check if partner signaled our agreed real sign!
  const noticeChance = level === "hard" ? 96 : level === "medium" ? 84 : 62;
  if (partnerSignaledReal(s, seat, myTeam) && rng.int(100) < noticeChance) {
    return {
      type: "call_jackpot",
      double: rules.doubleJackpot && hasFourOfAKind(myHand) ? true : undefined,
    };
  }

  // 2. If I hold 4-of-a-kind:
  if (hasFourOfAKind(myHand)) {
    if (rules.selfJackpot && rng.int(100) < 50) {
      return { type: "call_jackpot" };
    }
    if (plan) {
      const myLast = [...s.recentTells].reverse().find((t) => t.seat === seat);
      const alreadySignaled = myLast?.signal === plan.realSign;
      if (!alreadySignaled) {
        return {
          type: "signal",
          signal: plan.realSign,
          text: plan.realSign === "custom" ? (plan.customWord ?? undefined) : undefined,
        };
      }
    }
  }

  // 3. Fair pattern-based Suspect on an opponent who reused a publicly observed tell:
  const susTarget = findSuspiciousOpponent(s, seat, myTeam, level, rules);
  if (susTarget !== null && rng.int(100) < (level === "hard" ? 65 : 35)) {
    return { type: "call_suspect", targetSeat: susTarget };
  }

  // 4. Occasional decoy/bluff tell on Medium/Hard when close (3-of-a-kind):
  if (
    level !== "easy" &&
    plan &&
    handProgress(myHand).count === 3 &&
    rng.int(100) < (level === "hard" ? 16 : 10)
  ) {
    const pool = allowedBuiltInSignals(rules.signalPool).filter((x) => x.id !== plan.realSign);
    const decoy: JackpotSignalId | undefined =
      plan.fakeSign ?? pool[rng.int(Math.max(1, pool.length))]?.id;
    if (decoy) return { type: "signal", signal: decoy };
  }

  // 5. Card play action for current passMode:
  if (rules.passMode === "center_swap") {
    const { group: keepGroup } = handProgress(myHand);
    const wantedIdx = s.center.findIndex(
      (c) => isWildCard(c) || (keepGroup !== null && cardGroup(c) === keepGroup),
    );
    const giveCard = pickCardToPass(myHand, null);
    if (
      wantedIdx >= 0 &&
      giveCard &&
      !isWildCard(giveCard) &&
      (cardGroup(giveCard) !== keepGroup || isWildCard(s.center[wantedIdx] ?? ""))
    ) {
      return { type: "swap_center", handCard: giveCard, centerIndex: wantedIdx };
    }
    // Easy bots occasionally take a random center card; Medium/Hard vote Flush when nothing helps.
    if (level === "easy" && s.center.length > 0 && giveCard && rng.int(100) < 40) {
      return { type: "swap_center", handCard: giveCard, centerIndex: rng.int(s.center.length) };
    }
    return { type: "vote_flush" };
  }

  // Relay or Simultaneous pass:
  const blocked =
    rules.passMode === "relay" && rules.noPassBack ? (s.lastReceived[seat] ?? null) : null;
  const passCard =
    level === "easy" && rng.int(100) < 25
      ? ((blocked && myHand.length > 1 ? myHand.filter((c) => c !== blocked) : myHand)[
          rng.int(Math.max(1, blocked && myHand.length > 1 ? myHand.length - 1 : myHand.length))
        ] ??
        myHand[0] ??
        "")
      : pickCardToPass(myHand, blocked);

  return { type: "pass", card: passCard };
}

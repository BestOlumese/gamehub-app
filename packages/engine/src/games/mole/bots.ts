import type { BotLevel, Rng, SeatIndex } from "../../types";
import { getMoleMap, getRoom, nextStepToward, ventTargetsFor } from "./maps";
import { isMoleTeam, isResidentTeam } from "./rules";
import type { MoleAction, MolePlayerState, MoleRules, MoleState } from "./types";

/**
 * Pure, fair Mole bots: inspect ONLY what this seat can legally perceive
 * (its own player record, occupants/bodies/alerts in its own room or active CCTV,
 * plus public meeting clues & vote state). Never peek at hidden roles of other players
 * (except fellow Moles when this bot is itself a Mole).
 */
function visibleSeatsInRoom(s: MoleState, room: string): MolePlayerState[] {
  return s.roster.filter((p) => p.alive && p.room === room);
}

function chooseRoamAction(
  level: BotLevel,
  s: MoleState,
  me: MolePlayerState,
  rules: MoleRules,
  rng: Rng,
): MoleAction {
  const map = getMoleMap(s.mapId);
  const myRoomDef = getRoom(map, me.room);
  const lockedRoom = s.sabotage?.kind === "lock" ? s.sabotage.targetRoom : null;
  const roomLocked = lockedRoom === me.room;
  const canMoveNow = rules.moveMode === "simultaneous" || s.lastNow >= me.moveReadyAt;

  // 1. Ghosts only finish remaining Resident tasks.
  if (!me.alive) {
    if (!isResidentTeam(me.role)) return { type: "wait" };
    const nextTask = me.tasks.find((t) => !t.done);
    if (!nextTask) return { type: "wait" };
    if (nextTask.room === me.room) return { type: "complete_task", taskId: nextTask.id };
    if (!canMoveNow) return { type: "wait" };
    const step = nextStepToward(map, me.room, nextTask.room, null);
    return step ? { type: "move", to: step } : { type: "wait" };
  }

  const othersHere = visibleSeatsInRoom(s, me.room).filter((p) => p.seat !== me.seat);
  const bodyHere = s.bodies.find((b) => !b.reported && b.room === me.room);

  // 2. Mole logic (uses only fellow Mole knowledge + own room sight).
  if (isMoleTeam(me.role)) {
    const victimsHere = othersHere.filter((p) => !isMoleTeam(p.role));
    const fellowHere = othersHere.filter((p) => isMoleTeam(p.role));
    const aliveMoles = s.roster.filter((p) => p.alive && isMoleTeam(p.role)).length;
    const aliveNonMoles = s.roster.filter((p) => p.alive && !isMoleTeam(p.role)).length;
    const oneKillWins = aliveMoles >= aliveNonMoles - 1;

    // Kill if alone with 1 victim (or winning kill, or Easy bot reckless kill) and cooldown ready
    if (
      victimsHere.length > 0 &&
      s.lastNow >= me.killReadyAt &&
      (victimsHere.length === 1 || oneKillWins || (level === "easy" && rng.int(3) === 0)) &&
      (fellowHere.length === 0 || victimsHere.length === 1 || oneKillWins)
    ) {
      const victim = victimsHere[rng.int(victimsHere.length)];
      if (victim) {
        return { type: "kill", target: victim.seat };
      }
    }

    // Escape via shortcut ("vent") immediately if standing on a body with a vent!
    const vents = ventTargetsFor(map, me.room);
    if (canMoveNow && bodyHere && vents.length > 0 && othersHere.length === 0) {
      const dest = vents[rng.int(vents.length)];
      if (dest) return { type: "vent", to: dest.id };
    }

    // Occasionally trigger sabotage when cooldown ready, none active, and not Easy
    if (
      !s.sabotage &&
      s.lastNow >= s.sabotageReadyAt &&
      level !== "easy" &&
      rng.int(level === "hard" ? 5 : 8) === 0
    ) {
      const kind = rng.int(3) === 0 ? "crisis" : "blackout";
      return { type: "sabotage", kind };
    }

    // Self-report rarely on Hard if witnesses walk in
    if (bodyHere && othersHere.length > 0 && level === "hard" && rng.int(3) === 0) {
      return { type: "report" };
    }

    // Roam naturally toward adjacent unlocked rooms (avoid lingering on an unreported body)
    if (canMoveNow && !roomLocked && myRoomDef) {
      const openNeighbors = myRoomDef.neighbors.filter((n) => n !== lockedRoom);
      if (openNeighbors.length > 0) {
        const pick = openNeighbors[rng.int(openNeighbors.length)];
        if (pick) return { type: "move", to: pick };
      }
    }
    return { type: "wait" };
  }

  // 3. Report unreported bodies in my room! (Cruise may occasionally ignore to look sus)
  if (bodyHere && (me.role !== "cruise" || rng.int(3) !== 0)) {
    return { type: "report" };
  }

  // 4. Watchman: if literally saw someone vent into this room, confront them!
  if (me.role === "watchman" && !me.watchmanUsed) {
    const ventSuspect = s.ventAlerts.find(
      (a) => a.room === me.room && othersHere.some((o) => o.seat === a.seat),
    );
    if (ventSuspect) {
      return { type: "confront", target: ventSuspect.seat };
    }
  }

  // 5. Guard: shield another alive player in the room once per round
  if (me.role === "guard" && me.guardUsedRound < s.round && othersHere.length > 0) {
    const target = othersHere[rng.int(othersHere.length)];
    if (target) return { type: "protect", target: target.seat };
  }

  // 6. Respond to active Crisis or Blackout sabotage!
  if (s.sabotage?.kind === "crisis") {
    const unfixed = map.crisisRooms.filter((r) => !s.sabotage?.fixedNodes.includes(r));
    if (unfixed.includes(me.room)) return { type: "fix_sabotage" };
    const goal = unfixed[0];
    if (canMoveNow && goal && !roomLocked) {
      const step = nextStepToward(map, me.room, goal, lockedRoom);
      if (step) return { type: "move", to: step };
    }
  }
  if (s.sabotage?.kind === "blackout" && (level === "hard" || rng.int(2) === 0)) {
    if (me.room === map.powerRoom) return { type: "fix_sabotage" };
    if (canMoveNow && !roomLocked) {
      const step = nextStepToward(map, me.room, map.powerRoom, lockedRoom);
      if (step) return { type: "move", to: step };
    }
  }

  // 7. Resident tasks: finish task in current room or walk toward next unfinished task
  if (isResidentTeam(me.role)) {
    const taskHere = me.tasks.find((t) => !t.done && t.room === me.room);
    if (taskHere) return { type: "complete_task", taskId: taskHere.id };

    const nextTask = me.tasks.find((t) => !t.done);
    if (canMoveNow && nextTask && !roomLocked) {
      const step = nextStepToward(map, me.room, nextTask.room, lockedRoom);
      if (step) return { type: "move", to: step };
    }

    // All tasks done: head to CCTV room and patrol!
    if (me.room === map.cctvRoom && !me.onCams && s.sabotage?.kind !== "blackout") {
      return { type: "cam_toggle" };
    }
  }

  // Default patrol move
  if (canMoveNow && !roomLocked && myRoomDef) {
    const openNeighbors = myRoomDef.neighbors.filter((n) => n !== lockedRoom);
    if (openNeighbors.length > 0) {
      const pick = openNeighbors[rng.int(openNeighbors.length)];
      if (pick) return { type: "move", to: pick };
    }
  }
  return { type: "wait" };
}

/** Fair suspicion scoring during a meeting based ONLY on public clues & this seat's own sightings. */
function pickMeetingVote(
  level: BotLevel,
  s: MoleState,
  me: MolePlayerState,
  rng: Rng,
): SeatIndex | "skip" {
  const aliveOthers = s.roster.filter((p) => p.alive && p.seat !== me.seat);
  if (aliveOthers.length === 0) return "skip";

  if (isMoleTeam(me.role)) {
    const targets = aliveOthers.filter((p) => !isMoleTeam(p.role));
    if (targets.length === 0) return "skip";
    // Pile onto whoever already has suspicion clues, or frame a non-Mole
    const clues = s.meeting?.clues ?? [];
    const susTarget = clues.find(
      (c) =>
        (c.kind === "sus" || c.kind === "saw_leave" || c.kind === "saw_vent") &&
        c.target !== undefined &&
        targets.some((t) => t.seat === c.target),
    );
    if (susTarget?.target !== undefined) return susTarget.target;
    if (rng.int(3) === 0) return "skip";
    return targets[rng.int(targets.length)]?.seat ?? "skip";
  }

  if (me.role === "cruise") {
    return rng.int(2) === 0 ? "skip" : (aliveOthers[rng.int(aliveOthers.length)]?.seat ?? "skip");
  }

  // Resident-team deduction from public clues (zero peeking at hidden roles!)
  const scores = new Map<number, number>();
  for (const p of aliveOthers) scores.set(p.seat, 0);

  for (const clue of s.meeting?.clues ?? []) {
    if (clue.target === undefined || !scores.has(clue.target)) continue;
    const prev = scores.get(clue.target) ?? 0;
    if (clue.kind === "saw_vent") scores.set(clue.target, prev + 6);
    else if (clue.kind === "saw_leave") scores.set(clue.target, prev + 3);
    else if (clue.kind === "sus" || clue.kind === "self_report") scores.set(clue.target, prev + 2);
    else if (clue.kind === "cleared") scores.set(clue.target, prev - 4);
    else if (clue.kind === "with_in") scores.set(clue.target, prev - 2);
  }

  let topSeat: SeatIndex | null = null;
  let topScore = 0;
  for (const [seat, sc] of scores.entries()) {
    if (sc > topScore) {
      topScore = sc;
      topSeat = seat;
    }
  }

  if (topSeat !== null && topScore >= (level === "hard" ? 2 : 3)) {
    return topSeat;
  }
  // If few players left (≤ 4), don't skip lightly on 1v3!
  if (aliveOthers.length <= 3 && rng.int(2) === 0) {
    return aliveOthers[rng.int(aliveOthers.length)]?.seat ?? "skip";
  }
  return "skip";
}

/**
 * Automatic bot off-turn replies (zero extra writes via botReply):
 * - Drops 1 witness/alibi clue when a meeting opens
 * - Immediately echoes `ready` when a human taps "Got it" (role_reveal) or "Ready to Vote" (meeting_discuss)
 */
export function botMeetingClue(s: MoleState, seat: SeatIndex): MoleAction | null {
  const me = s.roster[seat];
  if (!me || !me.alive) return null;

  if (s.phase === "role_reveal") {
    return s.readySeats.length > 0 && !s.readySeats.includes(seat) ? { type: "ready" } : null;
  }

  if (s.phase !== "meeting_discuss" || !s.meeting) return null;

  // 1. If a human tapped "Ready to Vote", bots agree right away so nobody waits on bots!
  if (s.readySeats.length > 0 && !s.readySeats.includes(seat)) {
    return { type: "ready" };
  }

  // At most 1 automatic clue per bot per meeting.
  if (s.meeting.clues.some((c) => c.by === seat)) return null;

  // 1. If bot is Mole: offer a plausible alibi or frame someone!
  if (isMoleTeam(me.role)) {
    return { type: "clue", kind: "doing_task", room: me.room };
  }

  // 2. Did I personally witness a shortcut emergence in my room?
  const ventSeen = s.ventAlerts.find((v) => v.room === me.room && v.seat !== seat);
  if (ventSeen && s.roster[ventSeen.seat]?.alive) {
    return { type: "clue", kind: "saw_vent", target: ventSeen.seat, room: ventSeen.room };
  }

  // 3. Did I witness someone leaving the body room (or entering my room from the body room)?
  if (s.meeting.bodyRoom) {
    const fled = s.footprints.find(
      (f) =>
        f.seat !== seat &&
        f.from === s.meeting?.bodyRoom &&
        (f.to === me.room || f.from === me.room) &&
        s.roster[f.seat]?.alive,
    );
    if (fled) {
      return { type: "clue", kind: "saw_leave", target: fled.seat, room: s.meeting.bodyRoom };
    }
  }

  // 4. Did I witness someone perform a Visual Task in my room?
  const cleared = s.visualAlerts.find((v) => v.room === me.room && v.seat !== seat);
  if (cleared && s.roster[cleared.seat]?.alive) {
    return { type: "clue", kind: "cleared", target: cleared.seat };
  }

  // 5. Was I sharing my room with someone else? Vouch!
  const buddy = s.roster.find((p) => p.alive && p.seat !== seat && p.room === me.room);
  if (buddy) {
    return { type: "clue", kind: "with_in", target: buddy.seat, room: me.room };
  }

  return { type: "clue", kind: "doing_task", room: me.room };
}

export function moleBot(
  level: BotLevel,
): (s: MoleState, seat: SeatIndex, rules: MoleRules, rng: Rng) => MoleAction {
  return (s, seat, rules, rng) => {
    const me = s.roster[seat];
    if (!me) return { type: "wait" };
    if (s.phase === "meeting_vote") {
      return { type: "vote", target: pickMeetingVote(level, s, me, rng) };
    }
    if (s.phase === "roam") {
      return chooseRoamAction(level, s, me, rules, rng);
    }
    return { type: "wait" };
  };
}

import { err, ok } from "../../result";
import type { GameDefinition, GameEvent, SeatIndex } from "../../types";
import { botMeetingClue, moleBot } from "./bots";
import { getMoleMap, getRoom, ventTargetsFor } from "./maps";
import {
  isMoleTeam,
  isResidentTeam,
  moleChaos,
  moleCountFor,
  moleDetective,
  moleNaija,
  moleQuick,
} from "./rules";
import { moleActionSchema, moleRulesSchema } from "./schemas";
import type {
  MoleAction,
  MoleMeetingView,
  MolePlayerState,
  MolePublicPlayer,
  MoleRole,
  MoleRules,
  MoleSimMove,
  MoleState,
  MoleTask,
  MoleTeam,
  MoleTimelineEvent,
  MoleView,
  MoleVisibleOccupant,
  MoleWinReason,
} from "./types";

const ROLE_REVEAL_MS = 5_000;
const EJECT_REVEAL_MS = 4_500;
const LIVE_MOVE_COOLDOWN_MS = 1_500;
const SIM_STEP_MS = 10_000;
const CRISIS_MS = 30_000;
const LOCK_MS = 10_000;
const MAX_ROAM_MS = 8 * 60_000;
const MAX_ROUNDS = 12;
const MAX_CLUES_PER_SEAT = 3;
const FOOTPRINT_WINDOW_MS = 8_000;
const SIGHTING_WINDOW_MS = 5_000;
const VISUAL_WINDOW_MS = 6_000;

function cloneState(s: MoleState): MoleState {
  return {
    ...s,
    readySeats: [...s.readySeats],
    sabotage: s.sabotage ? { ...s.sabotage, fixedNodes: [...s.sabotage.fixedNodes] } : null,
    bodies: s.bodies.map((b) => ({ ...b })),
    footprints: s.footprints.map((f) => ({ ...f })),
    ventAlerts: s.ventAlerts.map((v) => ({ ...v })),
    visualAlerts: s.visualAlerts.map((v) => ({ ...v })),
    roster: s.roster.map((p) => ({
      ...p,
      tasks: p.tasks.map((t) => ({ ...t })),
      queued: p.queued ? { ...p.queued } : null,
    })),
    meeting: s.meeting
      ? {
          ...s.meeting,
          clues: s.meeting.clues.map((c) => ({ ...c })),
          votes: { ...s.meeting.votes },
        }
      : null,
    timeline: s.timeline.map((t) => ({ ...t })),
    winners: [...s.winners],
  };
}

function logEvent(d: MoleState, ev: Omit<MoleTimelineEvent, "seq" | "round" | "at">, now: number) {
  d.timeline.push({
    seq: d.timeline.length + 1,
    round: d.round,
    at: now,
    ...ev,
  });
}

function taskProgressOf(roster: readonly MolePlayerState[]): { done: number; total: number } {
  let done = 0;
  let total = 0;
  for (const p of roster) {
    if (!isResidentTeam(p.role)) continue;
    for (const t of p.tasks) {
      total++;
      if (t.done) done++;
    }
  }
  return { done, total };
}

function pruneTransient(d: MoleState, now: number) {
  d.footprints = d.footprints.filter((f) => now - f.at <= FOOTPRINT_WINDOW_MS);
  d.ventAlerts = d.ventAlerts.filter((v) => now - v.at <= SIGHTING_WINDOW_MS);
  d.visualAlerts = d.visualAlerts.filter((v) => now - v.at <= VISUAL_WINDOW_MS);
  if (d.sabotage?.kind === "lock" && d.sabotage.endsAt !== null && now >= d.sabotage.endsAt) {
    d.sabotage = null;
  }
}

function endMatch(
  d: MoleState,
  team: MoleTeam,
  reason: MoleWinReason,
  winners: SeatIndex[],
  now: number,
  events: GameEvent[],
) {
  d.phase = "ended";
  d.phaseEndsAt = null;
  d.roamEndsAt = null;
  d.winTeam = team;
  d.winReason = reason;
  d.winners = [...winners];
  logEvent(d, { kind: "win", detail: `${team}:${reason}` }, now);
  events.push({ type: "match_ended", team, reason, winners: [...winners] });
}

function checkWinConditions(d: MoleState, now: number, events: GameEvent[]): boolean {
  if (d.phase === "ended") return true;

  // 1. Crisis meltdown expiry
  if (d.sabotage?.kind === "crisis" && d.sabotage.endsAt !== null && now >= d.sabotage.endsAt) {
    const moles = d.roster.filter((p) => isMoleTeam(p.role)).map((p) => p.seat);
    endMatch(d, "moles", "crisis_meltdown", moles, now, events);
    return true;
  }

  // 2. All Resident-team tasks complete
  const prog = taskProgressOf(d.roster);
  if (prog.total > 0 && prog.done >= prog.total) {
    const res = d.roster.filter((p) => isResidentTeam(p.role)).map((p) => p.seat);
    endMatch(d, "residents", "tasks_done", res, now, events);
    return true;
  }

  // 3. Alive team parity
  const aliveMoles = d.roster.filter((p) => p.alive && isMoleTeam(p.role));
  const aliveNonMoles = d.roster.filter((p) => p.alive && !isMoleTeam(p.role));
  if (aliveMoles.length === 0) {
    const res = d.roster.filter((p) => isResidentTeam(p.role)).map((p) => p.seat);
    endMatch(d, "residents", "moles_ejected", res, now, events);
    return true;
  }
  if (aliveMoles.length >= aliveNonMoles.length) {
    const moles = d.roster.filter((p) => isMoleTeam(p.role)).map((p) => p.seat);
    endMatch(d, "moles", "mole_parity", moles, now, events);
    return true;
  }

  return false;
}

function enterRoam(d: MoleState, rules: MoleRules, now: number, events: GameEvent[]) {
  const map = getMoleMap(d.mapId);
  d.phase = "roam";
  d.simStep = 0;
  d.readySeats = [];
  d.meeting = null;
  d.bodies = [];
  d.footprints = [];
  d.ventAlerts = [];
  d.visualAlerts = [];
  d.sabotage = null;
  d.sabotageReadyAt = now + Math.min(12_000, rules.sabotageCooldownSeconds * 1000);
  d.roamEndsAt = now + MAX_ROAM_MS;
  d.phaseEndsAt = rules.moveMode === "simultaneous" ? now + SIM_STEP_MS : null;

  for (const p of d.roster) {
    p.room = map.bellRoom;
    p.prevRoom = null;
    p.movedAt = now;
    p.moveReadyAt = now;
    p.onCams = false;
    p.queued = null;
    p.guardShieldTarget = null;
    if (isMoleTeam(p.role)) {
      p.killReadyAt = now + Math.min(rules.killCooldownSeconds * 1000, 12_000);
    }
  }
  events.push({ type: "roam_started", round: d.round });
}

function startMeeting(
  d: MoleState,
  caller: SeatIndex,
  kind: "report" | "emergency",
  bodySeat: SeatIndex | null,
  bodyRoom: string | null,
  rules: MoleRules,
  now: number,
  events: GameEvent[],
) {
  const map = getMoleMap(d.mapId);
  d.phase = "meeting_discuss";
  d.phaseEndsAt = now + rules.discussSeconds * 1000;
  d.roamEndsAt = null;
  d.readySeats = [];
  d.sabotage = null;
  for (const b of d.bodies) b.reported = true;
  for (const p of d.roster) {
    p.onCams = false;
    p.queued = null;
  }

  d.meeting = {
    round: d.round,
    caller,
    kind,
    bodySeat,
    bodyRoom,
    clues: [],
    votes: {},
    ejected: null,
    ejectedRole: null,
    ejectReason: null,
  };

  logEvent(
    d,
    {
      kind,
      actor: caller,
      ...(bodySeat !== null ? { target: bodySeat } : {}),
      room: bodyRoom ?? map.bellRoom,
    },
    now,
  );
  events.push({ type: "meeting_started", kind, caller, bodySeat, bodyRoom });
}

function executeRoamAction(
  d: MoleState,
  seat: SeatIndex,
  action: MoleSimMove | { type: "cam_toggle" },
  rules: MoleRules,
  now: number,
  events: GameEvent[],
): string | null {
  const map = getMoleMap(d.mapId);
  const p = d.roster[seat];
  if (!p) return "BAD_ACTION";
  const lockedRoom = d.sabotage?.kind === "lock" ? d.sabotage.targetRoom : null;

  switch (action.type) {
    case "wait":
      return null;

    case "cam_toggle": {
      if (!p.alive || p.room !== map.cctvRoom) return "NOT_ALLOWED";
      if (!p.onCams && d.sabotage?.kind === "blackout") return "NOT_ALLOWED";
      p.onCams = !p.onCams;
      events.push({ type: "cams_toggled", seat, on: p.onCams });
      return null;
    }

    case "move": {
      if (rules.moveMode === "live" && now < p.moveReadyAt) return "NOT_ALLOWED";
      const curDef = getRoom(map, p.room);
      if (!curDef || !curDef.neighbors.includes(action.to)) return "ILLEGAL_MOVE";
      // Ghosts glide through locked doors; alive players are blocked.
      if (p.alive && lockedRoom && (p.room === lockedRoom || action.to === lockedRoom)) {
        return "NOT_ALLOWED";
      }
      const from = p.room;
      p.prevRoom = from;
      p.room = action.to;
      p.movedAt = now;
      p.moveReadyAt = now + LIVE_MOVE_COOLDOWN_MS;
      p.onCams = false;
      if (p.alive) {
        d.footprints.push({ seat, from, to: action.to, at: now });
      }
      events.push({ type: "moved", seat, from, to: action.to });
      return null;
    }

    case "vent": {
      if (!p.alive || !isMoleTeam(p.role)) return "NOT_ALLOWED";
      if (rules.moveMode === "live" && now < p.moveReadyAt) return "NOT_ALLOWED";
      const targets = ventTargetsFor(map, p.room);
      if (!targets.some((r) => r.id === action.to)) return "ILLEGAL_MOVE";
      const from = p.room;
      p.prevRoom = from;
      p.room = action.to;
      p.movedAt = now;
      p.moveReadyAt = now + LIVE_MOVE_COOLDOWN_MS;
      p.onCams = false;
      d.ventAlerts.push({ seat, room: action.to, at: now });
      logEvent(d, { kind: "vent", actor: seat, room: action.to, detail: from }, now);
      events.push({ type: "vented", seat, room: action.to });
      return null;
    }

    case "complete_task": {
      if (!isResidentTeam(p.role)) return "NOT_ALLOWED";
      const task = p.tasks.find((t) => t.id === action.taskId);
      if (!task || task.done || task.room !== p.room) return "ILLEGAL_MOVE";
      task.done = true;
      p.tasksCompleted++;
      if (task.kind === "visual" && d.visualTasks && p.alive) {
        d.visualAlerts.push({ seat, room: p.room, at: now });
        logEvent(d, { kind: "visual_task", actor: seat, room: p.room, detail: task.label }, now);
        events.push({ type: "visual_task", seat, room: p.room });
      } else {
        events.push({ type: "task_done", seat, room: p.room });
      }
      return null;
    }

    case "kill": {
      if (!p.alive || !isMoleTeam(p.role)) return "NOT_ALLOWED";
      if (now < p.killReadyAt) return "NOT_ALLOWED";
      const target = d.roster[action.target];
      if (!target || !target.alive || isMoleTeam(target.role) || target.room !== p.room) {
        return "ILLEGAL_MOVE";
      }
      // Check if Guard shielded this target!
      const protector = d.roster.find(
        (g) => g.role === "guard" && g.guardShieldTarget === target.seat,
      );
      p.killReadyAt = now + rules.killCooldownSeconds * 1000;
      if (protector) {
        protector.guardShieldTarget = null;
        logEvent(
          d,
          { kind: "shield_block", actor: protector.seat, target: target.seat, room: p.room },
          now,
        );
        events.push({ type: "shield_blocked", target: target.seat, room: p.room });
        return null;
      }

      target.alive = false;
      target.onCams = false;
      p.kills++;
      d.bodies.push({ seat: target.seat, room: p.room, killedAt: now, reported: false });
      logEvent(d, { kind: "kill", actor: seat, target: target.seat, room: p.room }, now);
      events.push({ type: "knocked_out", target: target.seat, room: p.room });
      return null;
    }

    case "sabotage": {
      if (!p.alive || !isMoleTeam(p.role)) return "NOT_ALLOWED";
      if (d.sabotage || now < d.sabotageReadyAt) return "NOT_ALLOWED";
      if (action.kind === "lock") {
        const targetRoom = action.room && getRoom(map, action.room) ? action.room : p.room;
        d.sabotage = {
          kind: "lock",
          by: seat,
          startedAt: now,
          endsAt: now + LOCK_MS,
          targetRoom,
          fixedNodes: [],
        };
      } else if (action.kind === "crisis") {
        d.sabotage = {
          kind: "crisis",
          by: seat,
          startedAt: now,
          endsAt: now + CRISIS_MS,
          targetRoom: null,
          fixedNodes: [],
        };
      } else {
        d.sabotage = {
          kind: "blackout",
          by: seat,
          startedAt: now,
          endsAt: null,
          targetRoom: null,
          fixedNodes: [],
        };
        for (const r of d.roster) r.onCams = false;
      }
      d.sabotageReadyAt = now + rules.sabotageCooldownSeconds * 1000;
      logEvent(
        d,
        {
          kind: "sabotage",
          actor: seat,
          room: d.sabotage.targetRoom ?? map.powerRoom,
          detail: action.kind,
        },
        now,
      );
      events.push({ type: "sabotage_started", kind: action.kind });
      return null;
    }

    case "fix_sabotage": {
      if (!p.alive || !d.sabotage) return "NOT_ALLOWED";
      if (d.sabotage.kind === "blackout") {
        if (p.room !== map.powerRoom) return "ILLEGAL_MOVE";
        d.sabotage = null;
        p.sabotagesFixed++;
        logEvent(d, { kind: "sabotage_fixed", actor: seat, room: p.room, detail: "blackout" }, now);
        events.push({ type: "sabotage_fixed", kind: "blackout", seat });
        return null;
      }
      if (d.sabotage.kind === "crisis") {
        if (!map.crisisRooms.includes(p.room) || d.sabotage.fixedNodes.includes(p.room)) {
          return "ILLEGAL_MOVE";
        }
        d.sabotage.fixedNodes.push(p.room);
        p.sabotagesFixed++;
        if (d.sabotage.fixedNodes.length >= map.crisisRooms.length) {
          d.sabotage = null;
          logEvent(d, { kind: "sabotage_fixed", actor: seat, room: p.room, detail: "crisis" }, now);
          events.push({ type: "sabotage_fixed", kind: "crisis", seat });
        } else {
          events.push({ type: "crisis_node_fixed", room: p.room, seat });
        }
        return null;
      }
      return "NOT_ALLOWED";
    }

    case "protect": {
      if (!p.alive || p.role !== "guard" || p.guardUsedRound >= d.round) return "NOT_ALLOWED";
      const target = d.roster[action.target];
      if (!target || !target.alive || target.seat === seat || target.room !== p.room) {
        return "ILLEGAL_MOVE";
      }
      p.guardShieldTarget = target.seat;
      p.guardUsedRound = d.round;
      events.push({ type: "guard_shielded", seat });
      return null;
    }

    case "confront": {
      if (!p.alive || p.role !== "watchman" || p.watchmanUsed) return "NOT_ALLOWED";
      const target = d.roster[action.target];
      if (!target || !target.alive || target.seat === seat || target.room !== p.room) {
        return "ILLEGAL_MOVE";
      }
      p.watchmanUsed = true;
      if (isMoleTeam(target.role)) {
        target.alive = false;
        target.onCams = false;
        p.kills++;
        d.bodies.push({ seat: target.seat, room: p.room, killedAt: now, reported: false });
        logEvent(d, { kind: "watchman_hit", actor: seat, target: target.seat, room: p.room }, now);
        events.push({ type: "watchman_hit", seat, target: target.seat, room: p.room });
      } else {
        p.alive = false;
        p.onCams = false;
        d.bodies.push({ seat, room: p.room, killedAt: now, reported: false });
        logEvent(d, { kind: "watchman_miss", actor: seat, target: target.seat, room: p.room }, now);
        events.push({ type: "watchman_miss", seat, room: p.room });
      }
      return null;
    }

    default:
      return "BAD_ACTION";
  }
}

function resolveSimultaneousStep(d: MoleState, rules: MoleRules, now: number, events: GameEvent[]) {
  // Priority order: Protections → Moves/Vents → Tasks/Fixes → Kills/Confronts → Sabotages.
  const priority = (a: MoleSimMove["type"]): number => {
    if (a === "protect") return 0;
    if (a === "move" || a === "vent") return 1;
    if (a === "complete_task" || a === "fix_sabotage") return 2;
    if (a === "kill" || a === "confront") return 3;
    if (a === "sabotage") return 4;
    return 5;
  };

  const entries = d.roster
    .filter((p) => p.queued !== null)
    .map((p) => ({ seat: p.seat, move: p.queued as MoleSimMove }))
    .sort((a, b) => priority(a.move.type) - priority(b.move.type) || a.seat - b.seat);

  for (const p of d.roster) p.queued = null;

  for (const item of entries) {
    if (d.phase !== "roam") break;
    executeRoamAction(d, item.seat, item.move, rules, now, events);
    if (checkWinConditions(d, now, events)) return;
  }

  d.simStep++;
  d.phaseEndsAt = now + SIM_STEP_MS;
  events.push({ type: "sim_resolved", step: d.simStep });
}

function finishMeetingVote(d: MoleState, now: number, events: GameEvent[]) {
  const m = d.meeting;
  if (!m) return;

  const counts = new Map<string, number>();
  for (const v of Object.values(m.votes)) {
    const key = String(v);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  let topKey: string | null = null;
  let topCount = 0;
  let tied = false;
  for (const [k, c] of counts.entries()) {
    if (c > topCount) {
      topCount = c;
      topKey = k;
      tied = false;
    } else if (c === topCount) {
      tied = true;
    }
  }

  if (!topKey || tied || topKey === "skip") {
    m.ejected = null;
    m.ejectedRole = null;
    m.ejectReason = tied ? "tie" : "skipped";
    logEvent(d, { kind: "skip_eject", detail: m.ejectReason }, now);
  } else {
    const ejectedSeat = Number(topKey);
    const target = d.roster[ejectedSeat];
    if (target) {
      target.alive = false;
      target.ejected = true;
      m.ejected = ejectedSeat;
      m.ejectedRole = target.role;
      m.ejectReason = "voted";
      // Award correct-vote stat to Residents who voted out a Mole!
      if (isMoleTeam(target.role)) {
        for (const [voterStr, votedFor] of Object.entries(m.votes)) {
          if (votedFor === ejectedSeat) {
            const voter = d.roster[Number(voterStr)];
            if (voter && isResidentTeam(voter.role)) voter.correctVotes++;
          }
        }
      }
      logEvent(d, { kind: "eject", target: ejectedSeat, detail: target.role }, now);
    }
  }

  d.phase = "eject_reveal";
  d.phaseEndsAt = now + EJECT_REVEAL_MS;
  d.readySeats = [];
  events.push({
    type: "eject_revealed",
    ejected: m.ejected,
    reason: m.ejectReason,
  });
}

function simActiveSeats(s: MoleState): SeatIndex[] {
  return s.roster
    .filter(
      (p) =>
        p.queued === null && (p.alive || (isResidentTeam(p.role) && p.tasks.some((t) => !t.done))),
    )
    .map((p) => p.seat);
}

export const mole: GameDefinition<MoleState, MoleAction, MoleView, MoleRules> = {
  slug: "mole",
  minPlayers: 4,
  maxPlayers: 8,
  presets: {
    naija: moleNaija,
    chaos: moleChaos,
    quick: moleQuick,
    detective: moleDetective,
  },
  ruleSchema: moleRulesSchema,
  actionSchema: moleActionSchema,

  setup(players, ctx) {
    const { rules, rng, now } = ctx;
    const map = getMoleMap(rules.map);
    const shuffledSeats = rng.shuffle(Array.from({ length: players }, (_, i) => i));
    const molesCount = moleCountFor(players, rules.moles);

    const roleBySeat: MoleRole[] = Array.from({ length: players }, () => "resident");
    let cursor = 0;
    for (let i = 0; i < molesCount && cursor < shuffledSeats.length; i++, cursor++) {
      const s = shuffledSeats[cursor];
      if (s !== undefined) roleBySeat[s] = "mole";
    }

    const specials: MoleRole[] = [];
    if (rules.roleWatchman) specials.push("watchman");
    if (rules.roleAmebo) specials.push("amebo");
    if (rules.roleGuard) specials.push("guard");
    // Only deal Cruise if at least 2 Resident-team players remain after assigning Cruise.
    const remainingAfterMoles = players - molesCount;
    if (rules.roleCruise && remainingAfterMoles >= 3) specials.push("cruise");

    for (const sp of specials) {
      if (cursor >= shuffledSeats.length) break;
      const seat = shuffledSeats[cursor++];
      if (seat !== undefined) roleBySeat[seat] = sp;
    }

    const nonVisualRooms = map.rooms.filter((r) => !r.isVisual);
    const visualRoomDef = map.rooms.find((r) => r.isVisual);

    const roster: MolePlayerState[] = Array.from({ length: players }, (_, seat) => {
      const role = roleBySeat[seat] ?? "resident";
      const pool = rng.shuffle(nonVisualRooms);
      const picked =
        rules.visualTasks && visualRoomDef
          ? [visualRoomDef, ...pool.slice(0, Math.max(0, rules.tasksPerResident - 1))]
          : rng.shuffle(map.rooms).slice(0, rules.tasksPerResident);

      const tasks: MoleTask[] = picked.map((rm, idx) => ({
        id: `t-${seat}-${idx}-${rm.id}`,
        room: rm.id,
        kind: rm.taskKind,
        label: rm.taskLabel,
        done: false,
      }));

      return {
        seat,
        role,
        alive: true,
        ejected: false,
        room: map.bellRoom,
        prevRoom: null,
        movedAt: now,
        moveReadyAt: now,
        killReadyAt: now + rules.killCooldownSeconds * 1000,
        bellsLeft: rules.emergencyBells,
        onCams: false,
        tasks,
        watchmanUsed: false,
        guardShieldTarget: null,
        guardUsedRound: 0,
        queued: null,
        kills: 0,
        tasksCompleted: 0,
        sabotagesFixed: 0,
        correctVotes: 0,
      };
    });

    return {
      players,
      mapId: rules.map,
      moveMode: rules.moveMode,
      confirmEjects: rules.confirmEjects,
      anonymousVotes: rules.anonymousVotes,
      chatMode: rules.chatMode,
      visualTasks: rules.visualTasks,
      phase: "role_reveal",
      round: 1,
      simStep: 0,
      startedAt: now,
      lastNow: now,
      phaseEndsAt: now + ROLE_REVEAL_MS,
      roamEndsAt: null,
      readySeats: [],
      sabotageReadyAt: now + rules.sabotageCooldownSeconds * 1000,
      sabotage: null,
      bodies: [],
      footprints: [],
      ventAlerts: [],
      visualAlerts: [],
      roster,
      meeting: null,
      timeline: [],
      winTeam: null,
      winReason: null,
      winners: [],
    };
  },

  currentSeats(s) {
    if (s.phase === "roam") {
      if (s.moveMode === "simultaneous") return simActiveSeats(s);
      return s.roster
        .filter((p) => p.alive || (isResidentTeam(p.role) && p.tasks.some((t) => !t.done)))
        .map((p) => p.seat);
    }
    if (s.phase === "meeting_vote" && s.meeting) {
      return s.roster
        .filter((p) => p.alive && s.meeting?.votes[p.seat] === undefined)
        .map((p) => p.seat);
    }
    return [];
  },

  legalActions(s, seat, rules) {
    const p = s.roster[seat];
    if (!p) return [];
    const map = getMoleMap(s.mapId);

    if (s.phase === "meeting_discuss") {
      if (!p.alive || !s.meeting) return [];
      const count = s.meeting.clues.filter((c) => c.by === seat).length;
      return count < MAX_CLUES_PER_SEAT ? [{ type: "clue", kind: "skip" }] : [];
    }

    if (s.phase === "meeting_vote") {
      if (!p.alive || !s.meeting || s.meeting.votes[seat] !== undefined) return [];
      const actions: MoleAction[] = [{ type: "vote", target: "skip" }];
      for (const other of s.roster) {
        if (other.alive) actions.push({ type: "vote", target: other.seat });
      }
      return actions;
    }

    if (s.phase !== "roam") return [];
    if (s.moveMode === "simultaneous" && p.queued !== null) return [];

    const actions: MoleAction[] = [{ type: "wait" }];
    const lockedRoom = s.sabotage?.kind === "lock" ? s.sabotage.targetRoom : null;
    const curDef = getRoom(map, p.room);

    if (curDef) {
      for (const nb of curDef.neighbors) {
        if (!p.alive || !lockedRoom || (p.room !== lockedRoom && nb !== lockedRoom)) {
          actions.push({ type: "move", to: nb });
        }
      }
    }

    if (isResidentTeam(p.role)) {
      for (const t of p.tasks) {
        if (!t.done && t.room === p.room) {
          actions.push({ type: "complete_task", taskId: t.id });
        }
      }
    }

    if (!p.alive) return actions;

    // Report body
    if (s.bodies.some((b) => !b.reported && b.room === p.room)) {
      actions.push({ type: "report" });
    }
    // Emergency bell
    if (p.room === map.bellRoom && p.bellsLeft > 0 && !s.sabotage) {
      actions.push({ type: "emergency" });
    }
    // CCTV toggle (live mode)
    if (p.room === map.cctvRoom && s.sabotage?.kind !== "blackout" && s.moveMode === "live") {
      actions.push({ type: "cam_toggle" });
    }
    // Fix sabotage
    if (s.sabotage?.kind === "blackout" && p.room === map.powerRoom) {
      actions.push({ type: "fix_sabotage" });
    }
    if (
      s.sabotage?.kind === "crisis" &&
      map.crisisRooms.includes(p.room) &&
      !s.sabotage.fixedNodes.includes(p.room)
    ) {
      actions.push({ type: "fix_sabotage" });
    }

    // Mole actions
    if (isMoleTeam(p.role)) {
      for (const v of ventTargetsFor(map, p.room)) {
        actions.push({ type: "vent", to: v.id });
      }
      if (s.lastNow >= p.killReadyAt) {
        for (const o of s.roster) {
          if (o.alive && !isMoleTeam(o.role) && o.room === p.room) {
            actions.push({ type: "kill", target: o.seat });
          }
        }
      }
      if (!s.sabotage && s.lastNow >= s.sabotageReadyAt) {
        actions.push({ type: "sabotage", kind: "blackout" });
        actions.push({ type: "sabotage", kind: "crisis" });
        actions.push({ type: "sabotage", kind: "lock", room: p.room });
      }
    }

    // Special role actions
    if (p.role === "guard" && p.guardUsedRound < s.round) {
      for (const o of s.roster) {
        if (o.alive && o.seat !== seat && o.room === p.room) {
          actions.push({ type: "protect", target: o.seat });
        }
      }
    }
    if (p.role === "watchman" && !p.watchmanUsed) {
      for (const o of s.roster) {
        if (o.alive && o.seat !== seat && o.room === p.room) {
          actions.push({ type: "confront", target: o.seat });
        }
      }
    }
    void rules;
    return actions;
  },

  apply(s, { seat, action }, ctx) {
    const { rules, now } = ctx;
    if (s.phase === "ended") return err("GAME_OVER");
    const d = cloneState(s);
    d.lastNow = now;
    pruneTransient(d, now);
    const events: GameEvent[] = [];

    // Always check if crisis expired before processing new actions in roam!
    if (d.phase === "roam" && checkWinConditions(d, now, events)) {
      return ok(d, events);
    }

    const map = getMoleMap(d.mapId);
    const p = d.roster[seat];

    switch (action.type) {
      case "advance": {
        if (d.phase === "role_reveal") {
          enterRoam(d, rules, now, events);
          return ok(d, events);
        }
        if (d.phase === "meeting_discuss" && d.meeting) {
          d.phase = "meeting_vote";
          d.phaseEndsAt = now + rules.voteSeconds * 1000;
          d.readySeats = [];
          events.push({ type: "voting_opened" });
          return ok(d, events);
        }
        if (d.phase === "eject_reveal" && d.meeting) {
          const ej = d.meeting.ejected;
          if (ej !== null && d.roster[ej]?.role === "cruise") {
            endMatch(d, "cruise", "cruise_ejected", [ej], now, events);
            return ok(d, events);
          }
          if (checkWinConditions(d, now, events)) return ok(d, events);
          if (d.round >= MAX_ROUNDS) {
            const prog = taskProgressOf(d.roster);
            const resWins = prog.total > 0 && prog.done * 2 >= prog.total;
            const team: MoleTeam = resWins ? "residents" : "moles";
            const winners = d.roster
              .filter((r) => (resWins ? isResidentTeam(r.role) : isMoleTeam(r.role)))
              .map((r) => r.seat);
            endMatch(d, team, "time_limit", winners, now, events);
            return ok(d, events);
          }
          d.round++;
          enterRoam(d, rules, now, events);
          return ok(d, events);
        }
        return err("NOT_ALLOWED");
      }

      case "ready": {
        if (d.phase !== "role_reveal" && d.phase !== "meeting_discuss") {
          return err("NOT_ALLOWED");
        }
        if (!p || !p.alive) return err("NOT_ALLOWED");
        if (!d.readySeats.includes(seat)) {
          d.readySeats.push(seat);
          events.push({ type: "ready_marked", seat });
        }
        const allReady = d.roster.every((r) => !r.alive || d.readySeats.includes(r.seat));
        if (allReady) {
          if (d.phase === "role_reveal") {
            enterRoam(d, rules, now, events);
          } else if (d.phase === "meeting_discuss" && d.meeting) {
            d.phase = "meeting_vote";
            d.phaseEndsAt = now + rules.voteSeconds * 1000;
            d.readySeats = [];
            events.push({ type: "voting_opened" });
          }
        }
        return ok(d, events);
      }

      case "tick": {
        // Server-clock-validated phase sync: closes any expired timed phase immediately
        // if Cloudflare DO alarm jitter hasn't fired yet (never trusts client clock!).
        if (d.phase === "role_reveal") {
          if (d.phaseEndsAt !== null && now >= d.phaseEndsAt) {
            enterRoam(d, rules, now, events);
            return ok(d, events);
          }
          return err("NOT_ALLOWED");
        }
        if (d.phase === "meeting_discuss" && d.meeting) {
          if (d.phaseEndsAt !== null && now >= d.phaseEndsAt) {
            d.phase = "meeting_vote";
            d.phaseEndsAt = now + rules.voteSeconds * 1000;
            d.readySeats = [];
            events.push({ type: "voting_opened" });
            return ok(d, events);
          }
          return err("NOT_ALLOWED");
        }
        if (d.phase === "meeting_vote" && d.meeting) {
          if (d.phaseEndsAt !== null && now >= d.phaseEndsAt) {
            for (const r of d.roster) {
              if (r.alive && d.meeting.votes[r.seat] === undefined) {
                d.meeting.votes[r.seat] = "skip";
              }
            }
            finishMeetingVote(d, now, events);
            return ok(d, events);
          }
          return err("NOT_ALLOWED");
        }
        if (d.phase === "eject_reveal" && d.meeting) {
          if (d.phaseEndsAt !== null && now >= d.phaseEndsAt) {
            const ej = d.meeting.ejected;
            if (ej !== null && d.roster[ej]?.role === "cruise") {
              endMatch(d, "cruise", "cruise_ejected", [ej], now, events);
              return ok(d, events);
            }
            if (checkWinConditions(d, now, events)) return ok(d, events);
            if (d.round >= MAX_ROUNDS) {
              const prog = taskProgressOf(d.roster);
              const resWins = prog.total > 0 && prog.done * 2 >= prog.total;
              const team: MoleTeam = resWins ? "residents" : "moles";
              const winners = d.roster
                .filter((r) => (resWins ? isResidentTeam(r.role) : isMoleTeam(r.role)))
                .map((r) => r.seat);
              endMatch(d, team, "time_limit", winners, now, events);
              return ok(d, events);
            }
            d.round++;
            enterRoam(d, rules, now, events);
            return ok(d, events);
          }
          return err("NOT_ALLOWED");
        }
        if (d.phase !== "roam") return err("NOT_ALLOWED");
        if (checkWinConditions(d, now, events)) return ok(d, events);
        if (d.moveMode === "simultaneous" && d.phaseEndsAt !== null && now >= d.phaseEndsAt) {
          resolveSimultaneousStep(d, rules, now, events);
          return ok(d, events);
        }
        if (d.roamEndsAt !== null && now >= d.roamEndsAt) {
          const prog = taskProgressOf(d.roster);
          const resWins = prog.total > 0 && prog.done * 2 >= prog.total;
          const team: MoleTeam = resWins ? "residents" : "moles";
          const winners = d.roster
            .filter((r) => (resWins ? isResidentTeam(r.role) : isMoleTeam(r.role)))
            .map((r) => r.seat);
          endMatch(d, team, "time_limit", winners, now, events);
          return ok(d, events);
        }
        return err("NOT_ALLOWED");
      }

      case "clue": {
        if ((d.phase !== "meeting_discuss" && d.phase !== "meeting_vote") || !d.meeting) {
          return err("NOT_ALLOWED");
        }
        if (!p || !p.alive) return err("NOT_YOUR_TURN");
        const count = d.meeting.clues.filter((c) => c.by === seat).length;
        if (count >= MAX_CLUES_PER_SEAT) return err("NOT_ALLOWED");
        if (action.target !== undefined && (action.target < 0 || action.target >= d.players)) {
          return err("BAD_ACTION");
        }
        if (action.room !== undefined && !getRoom(map, action.room)) return err("BAD_ACTION");
        const clue = {
          id: `c-${d.round}-${d.meeting.clues.length}`,
          by: seat,
          kind: action.kind,
          ...(action.target !== undefined ? { target: action.target } : {}),
          ...(action.room !== undefined ? { room: action.room } : {}),
          at: now,
        };
        d.meeting.clues.push(clue);
        events.push({ type: "clue_posted", seat, kind: action.kind });
        return ok(d, events);
      }

      case "vote": {
        if (d.phase !== "meeting_vote" || !d.meeting) return err("NOT_ALLOWED");
        if (!p || !p.alive || d.meeting.votes[seat] !== undefined) return err("NOT_YOUR_TURN");
        if (action.target !== "skip") {
          const target = d.roster[action.target];
          if (!target || !target.alive) return err("ILLEGAL_MOVE");
        }
        d.meeting.votes[seat] = action.target;
        events.push({ type: "voted", seat });

        const allVoted = d.roster.every((r) => !r.alive || d.meeting?.votes[r.seat] !== undefined);
        if (allVoted) {
          finishMeetingVote(d, now, events);
        }
        return ok(d, events);
      }

      case "report": {
        if (d.phase !== "roam" || !p || !p.alive) return err("NOT_ALLOWED");
        const body = d.bodies.find((b) => !b.reported && b.room === p.room);
        if (!body) return err("ILLEGAL_MOVE");
        startMeeting(d, seat, "report", body.seat, body.room, rules, now, events);
        return ok(d, events);
      }

      case "emergency": {
        if (d.phase !== "roam" || !p || !p.alive) return err("NOT_ALLOWED");
        if (p.room !== map.bellRoom || p.bellsLeft <= 0 || d.sabotage) return err("ILLEGAL_MOVE");
        p.bellsLeft--;
        startMeeting(d, seat, "emergency", null, null, rules, now, events);
        return ok(d, events);
      }

      case "cam_toggle": {
        if (d.phase !== "roam" || !p) return err("NOT_ALLOWED");
        const fail = executeRoamAction(d, seat, action, rules, now, events);
        return fail ? err(fail as "NOT_ALLOWED" | "ILLEGAL_MOVE" | "BAD_ACTION") : ok(d, events);
      }

      case "move":
      case "complete_task":
      case "kill":
      case "vent":
      case "sabotage":
      case "fix_sabotage":
      case "protect":
      case "confront":
      case "wait": {
        if (d.phase !== "roam" || !p) return err("NOT_ALLOWED");
        if (d.moveMode === "simultaneous") {
          if (p.queued !== null) return err("NOT_YOUR_TURN");
          p.queued = action;
          events.push({ type: "action_queued", seat });
          if (simActiveSeats(d).length === 0) {
            resolveSimultaneousStep(d, rules, now, events);
          }
          return ok(d, events);
        }

        const fail = executeRoamAction(d, seat, action, rules, now, events);
        if (fail) return err(fail as "NOT_ALLOWED" | "ILLEGAL_MOVE" | "BAD_ACTION");
        checkWinConditions(d, now, events);
        return ok(d, events);
      }

      default:
        return err("BAD_ACTION");
    }
  },

  timeoutAction(s) {
    if (s.phase === "meeting_vote") return { type: "vote", target: "skip" };
    if (s.phase === "roam") {
      return s.moveMode === "simultaneous" ? { type: "wait" } : { type: "tick" };
    }
    return { type: "wait" };
  },

  autoAdvance(s, rules) {
    if (s.phase === "role_reveal") {
      return {
        seat: 0,
        action: { type: "advance" },
        afterMs: s.phaseEndsAt !== null ? Math.max(0, s.phaseEndsAt - s.lastNow) : ROLE_REVEAL_MS,
        ...(s.phaseEndsAt !== null ? { at: s.phaseEndsAt } : {}),
      };
    }
    if (s.phase === "meeting_discuss") {
      return {
        seat: 0,
        action: { type: "advance" },
        afterMs:
          s.phaseEndsAt !== null
            ? Math.max(0, s.phaseEndsAt - s.lastNow)
            : rules.discussSeconds * 1000,
        ...(s.phaseEndsAt !== null ? { at: s.phaseEndsAt } : {}),
      };
    }
    if (s.phase === "eject_reveal") {
      return {
        seat: 0,
        action: { type: "advance" },
        afterMs: s.phaseEndsAt !== null ? Math.max(0, s.phaseEndsAt - s.lastNow) : EJECT_REVEAL_MS,
        ...(s.phaseEndsAt !== null ? { at: s.phaseEndsAt } : {}),
      };
    }
    return null;
  },

  botReply(s, seat) {
    return botMeetingClue(s, seat);
  },

  turnDeadline(s, seat) {
    if (!this.currentSeats(s).includes(seat)) return null;
    if (s.phase === "meeting_vote") return s.phaseEndsAt;
    if (s.phase === "roam") {
      if (s.moveMode === "simultaneous") return s.phaseEndsAt;
      if (s.sabotage?.kind === "crisis" && s.sabotage.endsAt !== null) return s.sabotage.endsAt;
      return s.roamEndsAt;
    }
    return null;
  },

  timeoutCounts(s) {
    return s.phase === "meeting_vote";
  },

  eventPauses: {
    meeting_started: 800,
    eject_revealed: 700,
  },

  botThinkMs(s) {
    if (s.phase === "meeting_vote") return [900, 1_900];
    if (s.phase === "roam") {
      return s.moveMode === "simultaneous" ? [600, 1_400] : [2_200, 3_200];
    }
    return [500, 1_000];
  },

  view(s, viewer) {
    const map = getMoleMap(s.mapId);
    const isEnded = s.phase === "ended";
    const isSpectator = viewer === "spectator";
    const me = !isSpectator ? (s.roster[viewer] ?? null) : null;
    const isGhost = !!me && !me.alive;
    const isMole = !!me && isMoleTeam(me.role);
    const blackout = s.sabotage?.kind === "blackout";

    // Strict server-side Fog of War!
    let visibleRooms: string[] = [];
    if (isEnded || isGhost) {
      visibleRooms = map.rooms.map((r) => r.id);
    } else if (me) {
      const set = new Set<string>([me.room]);
      if (me.onCams && !blackout) {
        for (const cr of map.cctvRooms) set.add(cr);
      }
      visibleRooms = [...set];
    }
    const visSet = new Set(visibleRooms);

    const visibleOccupants: MoleVisibleOccupant[] = [];
    if (visibleRooms.length > 0) {
      for (const p of s.roster) {
        // Ghosts see other ghosts too; alive players only see alive players inside visibleRooms.
        if (!p.alive && !isGhost && !isEnded) continue;
        if (!visSet.has(p.room)) continue;
        // During blackout, non-Moles only see occupants inside their own room (CCTV is off).
        const shielded = s.roster.some((g) => g.role === "guard" && g.guardShieldTarget === p.seat);
        visibleOccupants.push({
          seat: p.seat,
          room: p.room,
          prevRoom: p.prevRoom,
          movedAt: p.movedAt,
          alive: p.alive,
          onCams: p.onCams,
          // Only reveal shield badge to the Guard themselves or at end.
          shielded: shielded && (isEnded || me?.role === "guard"),
        });
      }
    }

    const visibleBodies = s.bodies.filter((b) => !b.reported && visSet.has(b.room));

    // Recent hallway sightings in viewer's room (Amebo gets wider 8 s directional footprints!)
    const windowMs = me?.role === "amebo" ? FOOTPRINT_WINDOW_MS : SIGHTING_WINDOW_MS;
    const recentMovements =
      me && (!blackout || isMole || isGhost)
        ? s.footprints.filter(
            (f) =>
              s.lastNow - f.at <= windowMs &&
              (isGhost || isEnded || f.from === me.room || f.to === me.room),
          )
        : [];

    const ventAlerts = me
      ? s.ventAlerts.filter(
          (v) =>
            s.lastNow - v.at <= SIGHTING_WINDOW_MS && (isGhost || isEnded || v.room === me.room),
        )
      : [];

    const visualAlerts = me
      ? s.visualAlerts.filter(
          (v) => s.lastNow - v.at <= VISUAL_WINDOW_MS && (isGhost || isEnded || v.room === me.room),
        )
      : [];

    const players: MolePublicPlayer[] = s.roster.map((p) => ({
      seat: p.seat,
      alive: p.alive,
      ejected: p.ejected,
      role: isEnded || (p.ejected && s.confirmEjects) ? p.role : null,
      hasVoted: !!s.meeting && s.meeting.votes[p.seat] !== undefined,
      hasQueued: p.queued !== null,
      kills: isEnded ? p.kills : 0,
      tasksCompleted: isEnded ? p.tasksCompleted : 0,
      sabotagesFixed: isEnded ? p.sabotagesFixed : 0,
      correctVotes: isEnded ? p.correctVotes : 0,
    }));

    let meetingView: MoleMeetingView | null = null;
    if (s.meeting) {
      const revealVotes = s.phase === "eject_reveal" || isEnded;
      let tally: Record<string, number> | null = null;
      if (revealVotes) {
        tally = {};
        for (const v of Object.values(s.meeting.votes)) {
          const k = String(v);
          tally[k] = (tally[k] ?? 0) + 1;
        }
      }
      meetingView = {
        round: s.meeting.round,
        caller: s.meeting.caller,
        kind: s.meeting.kind,
        bodySeat: s.meeting.bodySeat,
        bodyRoom: s.meeting.bodyRoom,
        clues: s.meeting.clues,
        tally,
        votes: revealVotes && !s.anonymousVotes ? { ...s.meeting.votes } : null,
        myVote: me ? (s.meeting.votes[me.seat] ?? null) : null,
        ejected: s.meeting.ejected,
        ejectedRole:
          s.meeting.ejected !== null && (s.confirmEjects || isEnded) ? s.meeting.ejectedRole : null,
        ejectReason: s.meeting.ejectReason,
      };
    }

    return {
      phase: s.phase,
      mapId: s.mapId,
      moveMode: s.moveMode,
      chatMode: s.chatMode,
      round: s.round,
      simStep: s.simStep,
      phaseEndsAt: s.phaseEndsAt,
      readyCount: s.readySeats.length,
      readyTotal: s.roster.filter((r) => r.alive).length,
      myReady: me !== null && s.readySeats.includes(me.seat),
      sabotage: s.sabotage
        ? {
            kind: s.sabotage.kind,
            startedAt: s.sabotage.startedAt,
            endsAt: s.sabotage.endsAt,
            targetRoom: s.sabotage.targetRoom,
            fixedNodes: [...s.sabotage.fixedNodes],
          }
        : null,
      sabotageReadyAt: isMole ? s.sabotageReadyAt : null,
      taskProgress: taskProgressOf(s.roster),
      myRole: me ? me.role : null,
      fellowMoles: isMole
        ? s.roster.filter((r) => isMoleTeam(r.role) && r.seat !== me.seat).map((r) => r.seat)
        : [],
      myAlive: me ? me.alive : false,
      myRoom: me ? me.room : null,
      myPrevRoom: me ? me.prevRoom : null,
      myMoveReadyAt: me ? me.moveReadyAt : 0,
      myKillReadyAt: isMole && me ? me.killReadyAt : 0,
      myBellsLeft: me ? me.bellsLeft : 0,
      myOnCams: me ? me.onCams : false,
      myWatchmanUsed: me ? me.watchmanUsed : false,
      myGuardUsed: me ? me.guardUsedRound >= s.round : false,
      myQueued: me ? me.queued !== null : false,
      myTasks: me ? me.tasks.map((t) => ({ ...t })) : [],
      visibleRooms,
      visibleOccupants,
      visibleBodies,
      recentMovements,
      ventAlerts,
      visualAlerts,
      camsActive: !blackout && s.roster.some((r) => r.alive && r.onCams),
      players,
      meeting: meetingView,
      caseFile: isEnded ? s.timeline : [],
      winTeam: s.winTeam,
      winReason: s.winReason,
      winners: [...s.winners],
    };
  },

  isOver(s) {
    return s.phase === "ended";
  },

  ranking(s) {
    const winSet = new Set(s.winners);
    const rows = s.roster.map((p) => ({
      seat: p.seat,
      won: winSet.has(p.seat) ? 1 : 0,
      alive: p.alive ? 1 : 0,
      score: p.kills * 3 + p.tasksCompleted + p.sabotagesFixed * 2 + p.correctVotes * 2,
    }));
    rows.sort((a, b) => b.won - a.won || b.alive - a.alive || b.score - a.score || a.seat - b.seat);
    const groups: SeatIndex[][] = [];
    for (const r of rows) {
      const prev = groups.at(-1);
      const prevRow = prev ? rows.find((x) => x.seat === prev[0]) : null;
      if (prev && prevRow && prevRow.won === r.won && prevRow.won === 1) {
        // Winning teammates share 1st place cleanly (like Jackpot pairs).
        prev.push(r.seat);
      } else if (
        prev &&
        prevRow &&
        prevRow.won === r.won &&
        prevRow.alive === r.alive &&
        prevRow.score === r.score
      ) {
        prev.push(r.seat);
      } else {
        groups.push([r.seat]);
      }
    }
    return groups;
  },

  bots: {
    easy: moleBot("easy"),
    medium: moleBot("medium"),
    hard: moleBot("hard"),
  },
};

export {
  getMoleMap,
  getRoom,
  MOLE_MAP_IDS,
  MOLE_MAPS,
  nextStepToward,
  ventTargetsFor,
} from "./maps";
export {
  formatMoleClue,
  isMoleTeam,
  isResidentTeam,
  MOLE_AVATARS,
  MOLE_CLUE_PRESETS,
  moleChaos,
  moleCountFor,
  moleDetective,
  moleNaija,
  moleQuick,
  ROLE_INFO,
} from "./rules";
export { moleActionSchema, moleRulesSchema } from "./schemas";
export type {
  MoleAction,
  MoleBody,
  MoleChatMode,
  MoleClue,
  MoleClueKind,
  MoleFootprint,
  MoleMapDef,
  MoleMapId,
  MoleMeetingView,
  MoleMoveMode,
  MolePhase,
  MolePublicPlayer,
  MoleRole,
  MoleRoomDef,
  MoleRoomProp,
  MoleRules,
  MoleSabotage,
  MoleSabotageKind,
  MoleSighting,
  MoleState,
  MoleTask,
  MoleTaskKind,
  MoleTaskStyle,
  MoleTeam,
  MoleTimelineEvent,
  MoleView,
  MoleVisibleOccupant,
  MoleWinReason,
} from "./types";

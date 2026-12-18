import type { RuleConfigBase, SeatIndex } from "../../types";

export type MoleMapId = "compound" | "hostel" | "outpost" | "manor";
export type MoleRole = "resident" | "mole" | "watchman" | "amebo" | "guard" | "cruise";
export type MoleTeam = "residents" | "moles" | "cruise";
export type MoleMoveMode = "live" | "simultaneous";
export type MoleTaskStyle = "puzzles" | "hold" | "instant";
export type MoleChatMode = "meeting_only" | "always" | "clues_only";
export type MoleTaskKind = "fuse" | "wires" | "fuel" | "pass" | "keypad" | "visual";
export type MoleSabotageKind = "blackout" | "crisis" | "lock";
export type MolePhase =
  "role_reveal" | "roam" | "meeting_discuss" | "meeting_vote" | "eject_reveal" | "ended";

export type MoleWinReason =
  | "tasks_done"
  | "moles_ejected"
  | "mole_parity"
  | "crisis_meltdown"
  | "cruise_ejected"
  | "time_limit";

export type MoleClueKind =
  "saw_leave" | "with_in" | "sus" | "self_report" | "cleared" | "saw_vent" | "doing_task" | "skip";

export interface MoleRules extends RuleConfigBase {
  map: MoleMapId;
  moveMode: MoleMoveMode;
  moles: "auto" | 1 | 2;
  tasksPerResident: 3 | 4 | 5 | 6;
  taskStyle: MoleTaskStyle;
  visualTasks: boolean;
  killCooldownSeconds: 12 | 15 | 20 | 25 | 30;
  sabotageCooldownSeconds: 20 | 25 | 30;
  discussSeconds: 10 | 15 | 25 | 40;
  voteSeconds: 20 | 30 | 45;
  emergencyBells: 0 | 1 | 2;
  confirmEjects: boolean;
  anonymousVotes: boolean;
  chatMode: MoleChatMode;
  roleWatchman: boolean;
  roleAmebo: boolean;
  roleGuard: boolean;
  roleCruise: boolean;
}

export type MoleRoomProp =
  | "bell"
  | "generator"
  | "cctv"
  | "kitchen"
  | "lounge"
  | "store"
  | "tank"
  | "corridor"
  | "laundry"
  | "books"
  | "medbay"
  | "engine"
  | "lab"
  | "airlock"
  | "fountain"
  | "hearth";

export interface MoleRoomDef {
  id: string;
  name: string;
  short: string;
  /** Architectural box on a 600×420 SVG floorplan. */
  x: number;
  y: number;
  w: number;
  h: number;
  neighbors: readonly string[];
  prop: MoleRoomProp;
  taskKind: MoleTaskKind;
  taskLabel: string;
  isBell?: boolean;
  isCctv?: boolean;
  isPower?: boolean;
  isCrisis?: boolean;
  isVisual?: boolean;
  /** Mole shortcut network group (0 or 1); Moles can jump between rooms sharing a group. */
  ventGroup?: 0 | 1;
}

export interface MoleMapDef {
  id: MoleMapId;
  name: string;
  subtitle: string;
  accent: string;
  floorTint: string;
  wallTint: string;
  bellRoom: string;
  cctvRoom: string;
  powerRoom: string;
  crisisRooms: readonly [string, string];
  visualRoom: string;
  cctvRooms: readonly [string, string, string];
  blackoutName: string;
  crisisName: string;
  rooms: readonly MoleRoomDef[];
}

export interface MoleTask {
  id: string;
  room: string;
  kind: MoleTaskKind;
  label: string;
  done: boolean;
}

export interface MoleBody {
  seat: SeatIndex;
  room: string;
  killedAt: number;
  reported: boolean;
}

export interface MoleSabotage {
  kind: MoleSabotageKind;
  by: SeatIndex;
  startedAt: number;
  endsAt: number | null;
  targetRoom: string | null;
  fixedNodes: string[];
}

export interface MoleFootprint {
  seat: SeatIndex;
  from: string;
  to: string;
  at: number;
}

export interface MoleSighting {
  seat: SeatIndex;
  room: string;
  at: number;
}

export interface MoleClue {
  id: string;
  by: SeatIndex;
  kind: MoleClueKind;
  target?: SeatIndex;
  room?: string;
  at: number;
}

export interface MoleMeeting {
  round: number;
  caller: SeatIndex;
  kind: "report" | "emergency";
  bodySeat: SeatIndex | null;
  bodyRoom: string | null;
  clues: MoleClue[];
  votes: Record<number, SeatIndex | "skip">;
  ejected: SeatIndex | null;
  ejectedRole: MoleRole | null;
  ejectReason: "voted" | "tie" | "skipped" | null;
}

export interface MoleTimelineEvent {
  seq: number;
  round: number;
  at: number;
  kind:
    | "kill"
    | "shield_block"
    | "vent"
    | "sabotage"
    | "sabotage_fixed"
    | "visual_task"
    | "report"
    | "emergency"
    | "eject"
    | "skip_eject"
    | "watchman_hit"
    | "watchman_miss"
    | "win";
  actor?: SeatIndex;
  target?: SeatIndex;
  room?: string;
  detail?: string;
}

export interface MolePlayerState {
  seat: SeatIndex;
  role: MoleRole;
  alive: boolean;
  ejected: boolean;
  room: string;
  prevRoom: string | null;
  movedAt: number;
  moveReadyAt: number;
  killReadyAt: number;
  bellsLeft: number;
  onCams: boolean;
  tasks: MoleTask[];
  watchmanUsed: boolean;
  guardShieldTarget: SeatIndex | null;
  guardUsedRound: number;
  /** Simultaneous 10s-round queued action. */
  queued: MoleSimMove | null;
  /** Stats for awards & ranking. */
  kills: number;
  tasksCompleted: number;
  sabotagesFixed: number;
  correctVotes: number;
}

export type MoleSimMove =
  | { type: "move"; to: string }
  | { type: "complete_task"; taskId: string }
  | { type: "kill"; target: SeatIndex }
  | { type: "vent"; to: string }
  | { type: "sabotage"; kind: MoleSabotageKind; room?: string }
  | { type: "fix_sabotage" }
  | { type: "protect"; target: SeatIndex }
  | { type: "confront"; target: SeatIndex }
  | { type: "wait" };

export interface MoleState {
  players: number;
  mapId: MoleMapId;
  moveMode: MoleMoveMode;
  confirmEjects: boolean;
  anonymousVotes: boolean;
  chatMode: MoleChatMode;
  visualTasks: boolean;
  phase: MolePhase;
  round: number;
  /** Simultaneous-mode sub-tick counter inside a roam round. */
  simStep: number;
  startedAt: number;
  /** Most recent injected server clock (`ctx.now`) — keeps cooldowns & alert windows pure. */
  lastNow: number;
  phaseEndsAt: number | null;
  /** Safety max-roam deadline so live rooms always resolve cleanly. */
  roamEndsAt: number | null;
  /** Seats that clicked "Got it" (role_reveal) or "Ready to Vote" (meeting_discuss). */
  readySeats: SeatIndex[];
  sabotageReadyAt: number;
  sabotage: MoleSabotage | null;
  bodies: MoleBody[];
  footprints: MoleFootprint[];
  ventAlerts: MoleSighting[];
  visualAlerts: MoleSighting[];
  roster: MolePlayerState[];
  meeting: MoleMeeting | null;
  timeline: MoleTimelineEvent[];
  winTeam: MoleTeam | null;
  winReason: MoleWinReason | null;
  winners: SeatIndex[];
}

export type MoleAction =
  | { type: "move"; to: string }
  | { type: "complete_task"; taskId: string }
  | { type: "kill"; target: SeatIndex }
  | { type: "vent"; to: string }
  | { type: "sabotage"; kind: MoleSabotageKind; room?: string }
  | { type: "fix_sabotage" }
  | { type: "report" }
  | { type: "emergency" }
  | { type: "cam_toggle" }
  | { type: "protect"; target: SeatIndex }
  | { type: "confront"; target: SeatIndex }
  | { type: "wait" }
  | { type: "clue"; kind: MoleClueKind; target?: SeatIndex; room?: string }
  | { type: "vote"; target: SeatIndex | "skip" }
  | { type: "ready" }
  | { type: "advance" }
  | { type: "tick" };

export interface MolePublicPlayer {
  seat: SeatIndex;
  alive: boolean;
  ejected: boolean;
  /** Role is null unless game ended or seat was ejected with confirmEjects ON. */
  role: MoleRole | null;
  /** True during meeting_vote once this seat locked a vote. */
  hasVoted: boolean;
  /** True during simultaneous roam once this seat locked its step. */
  hasQueued: boolean;
  kills: number;
  tasksCompleted: number;
  sabotagesFixed: number;
  correctVotes: number;
}

export interface MoleVisibleOccupant {
  seat: SeatIndex;
  room: string;
  prevRoom: string | null;
  movedAt: number;
  alive: boolean;
  onCams: boolean;
  shielded: boolean;
}

export interface MoleMeetingView {
  round: number;
  caller: SeatIndex;
  kind: "report" | "emergency";
  bodySeat: SeatIndex | null;
  bodyRoom: string | null;
  clues: MoleClue[];
  /** Tally per target (seat index string or "skip"). Revealed in eject_reveal / ended. */
  tally: Record<string, number> | null;
  /** Per-voter breakdown (only when !anonymousVotes and revealed). */
  votes: Record<number, SeatIndex | "skip"> | null;
  myVote: SeatIndex | "skip" | null;
  ejected: SeatIndex | null;
  ejectedRole: MoleRole | null;
  ejectReason: "voted" | "tie" | "skipped" | null;
}

export interface MoleView {
  phase: MolePhase;
  mapId: MoleMapId;
  moveMode: MoleMoveMode;
  chatMode: MoleChatMode;
  round: number;
  simStep: number;
  phaseEndsAt: number | null;
  /** How many players tapped ready to skip role_reveal / meeting_discuss early. */
  readyCount: number;
  readyTotal: number;
  myReady: boolean;
  /** Active server sabotage (targetRoom & kind visible to all; `by` hidden until Case File). */
  sabotage: {
    kind: MoleSabotageKind;
    startedAt: number;
    endsAt: number | null;
    targetRoom: string | null;
    fixedNodes: string[];
  } | null;
  sabotageReadyAt: number | null;
  /** Shared task bar (Resident-team tasks only). */
  taskProgress: { done: number; total: number };
  /** Viewer's own private role (null for spectators). */
  myRole: MoleRole | null;
  /** Fellow Mole seats — ONLY populated if viewer is a Mole! */
  fellowMoles: SeatIndex[];
  myAlive: boolean;
  myRoom: string | null;
  myPrevRoom: string | null;
  myMoveReadyAt: number;
  myKillReadyAt: number;
  myBellsLeft: number;
  myOnCams: boolean;
  myWatchmanUsed: boolean;
  myGuardUsed: boolean;
  myQueued: boolean;
  myTasks: MoleTask[];
  /** Rooms currently visible to the viewer (strict server-side Fog of War). */
  visibleRooms: string[];
  /** Occupants strictly inside `visibleRooms` (empty for spectators during play). */
  visibleOccupants: MoleVisibleOccupant[];
  /** Unreported bodies strictly inside `visibleRooms`. */
  visibleBodies: MoleBody[];
  /** Fresh movements in/out of viewer's room (hidden during blackout for non-Moles). */
  recentMovements: MoleFootprint[];
  /** Fresh shortcut-emergence alerts in viewer's room. */
  ventAlerts: MoleSighting[];
  /** Fresh visual-task animations in viewer's room. */
  visualAlerts: MoleSighting[];
  /** True if any alive player is currently viewing Security CCTV (red light cue!). */
  camsActive: boolean;
  players: MolePublicPlayer[];
  meeting: MoleMeetingView | null;
  /** Full chronological Case File timeline — ONLY populated once `phase === "ended"`. */
  caseFile: MoleTimelineEvent[];
  winTeam: MoleTeam | null;
  winReason: MoleWinReason | null;
  winners: SeatIndex[];
}

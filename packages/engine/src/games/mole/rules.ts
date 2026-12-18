import type { MoleClue, MoleClueKind, MoleMapDef, MoleRole, MoleRules } from "./types";

export const moleNaija: MoleRules = {
  turnSeconds: 30,
  map: "compound",
  moveMode: "live",
  moles: "auto",
  tasksPerResident: 4,
  taskStyle: "puzzles",
  visualTasks: true,
  killCooldownSeconds: 20,
  sabotageCooldownSeconds: 25,
  discussSeconds: 15,
  voteSeconds: 30,
  emergencyBells: 1,
  confirmEjects: true,
  anonymousVotes: false,
  chatMode: "meeting_only",
  roleWatchman: false,
  roleAmebo: false,
  roleGuard: false,
  roleCruise: false,
};

export const moleChaos: MoleRules = {
  ...moleNaija,
  map: "hostel",
  killCooldownSeconds: 15,
  confirmEjects: false,
  anonymousVotes: true,
  roleWatchman: true,
  roleAmebo: true,
  roleGuard: true,
  roleCruise: true,
};

export const moleQuick: MoleRules = {
  ...moleNaija,
  map: "outpost",
  tasksPerResident: 3,
  taskStyle: "instant",
  killCooldownSeconds: 12,
  discussSeconds: 10,
  voteSeconds: 20,
};

export const moleDetective: MoleRules = {
  ...moleNaija,
  map: "manor",
  moveMode: "simultaneous",
  tasksPerResident: 5,
  discussSeconds: 25,
  voteSeconds: 45,
  roleWatchman: true,
  roleAmebo: true,
};

export function moleCountFor(players: number, setting: MoleRules["moles"]): number {
  if (setting === 1) return 1;
  if (setting === 2) return players >= 6 ? 2 : 1;
  return players >= 7 ? 2 : 1;
}

export function isMoleTeam(role: MoleRole): boolean {
  return role === "mole";
}

export function isResidentTeam(role: MoleRole): boolean {
  return role === "resident" || role === "watchman" || role === "amebo" || role === "guard";
}

export const ROLE_INFO: Record<
  MoleRole,
  { name: string; team: "Residents" | "Moles" | "Solo"; tagline: string; color: string }
> = {
  resident: {
    name: "Resident",
    team: "Residents",
    tagline: "Finish your compound tasks, watch CCTV, and vote out the Mole.",
    color: "#0A7B4C",
  },
  mole: {
    name: "The Mole",
    team: "Moles",
    tagline: "Knock out Residents alone, slip through shortcuts, and trigger sabotages.",
    color: "#A61E4D",
  },
  watchman: {
    name: "Watchman",
    team: "Residents",
    tagline:
      "Confront 1 suspect in your room. Right call eliminates the Mole; wrong call costs you.",
    color: "#1E56B5",
  },
  amebo: {
    name: "Amebo",
    team: "Residents",
    tagline: "See fresh footprints showing who entered or left your room in the last 8 s.",
    color: "#9E4B18",
  },
  guard: {
    name: "Guard",
    team: "Residents",
    tagline: "Shield 1 player in your room each round to block the next knock-out.",
    color: "#14777C",
  },
  cruise: {
    name: "Cruise",
    team: "Solo",
    tagline: "Wildcard! Trick everyone into voting you out in a meeting to win solo.",
    color: "#B85216",
  },
};

export type MoleAccessoryId =
  "cap" | "glasses" | "gele" | "headphones" | "bucket" | "crown" | "scarf" | "visor";

export const MOLE_AVATARS: ReadonlyArray<{
  id: MoleAccessoryId;
  name: string;
  color: string;
  soft: string;
}> = [
  { id: "cap", name: "Red Cap", color: "#D9473A", soft: "#FDECEA" },
  { id: "glasses", name: "Emerald Specs", color: "#0A7B4C", soft: "#E6F5EE" },
  { id: "gele", name: "Gold Gele", color: "#C4840F", soft: "#FEF5DC" },
  { id: "headphones", name: "Cobalt Beats", color: "#2563EB", soft: "#EDF3FC" },
  { id: "bucket", name: "Teal Bucket", color: "#14777C", soft: "#E6F4F4" },
  { id: "crown", name: "Plum Crown", color: "#8E44AD", soft: "#F6ECF9" },
  { id: "scarf", name: "Copper Scarf", color: "#C2541A", soft: "#FDF0E6" },
  { id: "visor", name: "Rose Visor", color: "#B8255F", soft: "#FCEBF1" },
];

export const MOLE_CLUE_PRESETS: ReadonlyArray<{
  kind: MoleClueKind;
  label: string;
  needsTarget: boolean;
  needsRoom: boolean;
}> = [
  { kind: "saw_leave", label: "Saw leave room", needsTarget: true, needsRoom: true },
  { kind: "with_in", label: "Was with", needsTarget: true, needsRoom: true },
  { kind: "sus", label: "Acting sus!", needsTarget: true, needsRoom: false },
  { kind: "cleared", label: "Cleared (safe)", needsTarget: true, needsRoom: false },
  { kind: "saw_vent", label: "Saw shortcut!", needsTarget: true, needsRoom: true },
  { kind: "self_report", label: "Self-report?", needsTarget: true, needsRoom: false },
  { kind: "doing_task", label: "Doing task in", needsTarget: false, needsRoom: true },
  { kind: "skip", label: "Vote skip", needsTarget: false, needsRoom: false },
];

export function formatMoleClue(
  clue: MoleClue,
  nameOf: (seat: number) => string,
  map: MoleMapDef,
): string {
  const who = clue.target !== undefined ? nameOf(clue.target) : "someone";
  const roomName = clue.room
    ? (map.rooms.find((r) => r.id === clue.room)?.short ?? clue.room)
    : "a room";
  switch (clue.kind) {
    case "saw_leave":
      return `I saw ${who} leave ${roomName}!`;
    case "with_in":
      return `I was with ${who} in ${roomName}.`;
    case "sus":
      return `${who} is acting very sus!`;
    case "cleared":
      return `${who} is clear — saw them do a task.`;
    case "saw_vent":
      return `Caught ${who} using a shortcut in ${roomName}!`;
    case "self_report":
      return `Could be a self-report by ${who}!`;
    case "doing_task":
      return `I was busy doing my task in ${roomName}.`;
    case "skip":
      return "Not enough proof yet — let's skip.";
  }
}

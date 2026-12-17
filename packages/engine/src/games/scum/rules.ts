import type { ScumBanterId, ScumDecree, ScumRules, ScumTitlePack } from "./types";

/** Naija Standard: 5-hand Points, Hostel titles, 15 s clock, Auto decks, Standard Interactive Tax, 2s Burn. */
export const scumNaija: ScumRules = {
  turnSeconds: 15,
  matchMode: "points",
  hands: 5,
  masterTarget: 3,
  titlePack: "hostel",
  decks: "auto",
  jokers: 0,
  taxLevel: "standard",
  swapMode: "interactive",
  firstHandLead: "three_clubs",
  subsequentLead: "scum",
  passMode: "hard",
  twosBurn: true,
  revolution: false,
  fourKindBomb: false,
  eightClear: false,
  noPowerFinish: false,
  superTwo: false,
  equalRankRule: "off",
  suitLock: false,
  hostelFlair: true,
  mastersDecree: false,
};

/** Hostel Chaos: Full boarding-school drama with Jokers, Revolution, Bombs, Super 2, 8-Clear, Power Foul & Master's Decree! */
export const scumChaos: ScumRules = {
  ...scumNaija,
  jokers: 2,
  revolution: true,
  fourKindBomb: true,
  eightClear: true,
  noPowerFinish: true,
  superTwo: true,
  equalRankRule: "skip_burn",
  mastersDecree: true,
};

/** Quick 3-Hand: Fast 10 s parlor sprint with Instant Auto-Swap. */
export const scumQuick: ScumRules = {
  ...scumNaija,
  turnSeconds: 10,
  hands: 3,
  swapMode: "auto",
};

/** Daifugō Pro: Classic titles, Revolution, 8-Clear, Suit Lock, and No Power-Card Finish. */
export const scumDaifugo: ScumRules = {
  ...scumNaija,
  titlePack: "classic",
  revolution: true,
  eightClear: true,
  suitLock: true,
  noPowerFinish: true,
};

export type RankTier = "master" | "vice_master" | "citizen" | "vice_scum" | "scum";

const TITLE_LABELS: Record<ScumTitlePack, Record<RankTier, string>> = {
  hostel: {
    master: "Master",
    vice_master: "Chief",
    citizen: "Citizen",
    vice_scum: "Vice Scum",
    scum: "Scum",
  },
  classic: {
    master: "President",
    vice_master: "Vice Pres.",
    citizen: "Citizen",
    vice_scum: "Vice Scum",
    scum: "Scum",
  },
  street: {
    master: "Oga Patapata",
    vice_master: "Chief",
    citizen: "Hustler",
    vice_scum: "Small Boy",
    scum: "Scum",
  },
};

/** Maps finishing position `pos` (0..players-1) to its social tier. */
export function tierForPosition(pos: number, players: number): RankTier {
  if (pos === 0) return "master";
  if (pos === players - 1) return "scum";
  if (players >= 4 && pos === 1) return "vice_master";
  if (players >= 4 && pos === players - 2) return "vice_scum";
  return "citizen";
}

export function titleForPosition(pos: number, players: number, pack: ScumTitlePack): string {
  return TITLE_LABELS[pack][tierForPosition(pos, players)];
}

export function titleForTier(tier: RankTier, pack: ScumTitlePack): string {
  return TITLE_LABELS[pack][tier];
}

export const SCUM_DECREES: ReadonlyArray<{
  id: ScumDecree;
  label: string;
  hint: string;
}> = [
  { id: "normal", label: "Normal Law", hint: "Play with standard room rules." },
  { id: "revolution", label: "Reverse Ranks", hint: "Hand starts in Revolution (3s beat 2s!)." },
  { id: "eight_clear", label: "8s Burn Pile", hint: "Any 8 instantly clears the table." },
  { id: "blitz", label: "10 s Blitz", hint: "Fast 10-second turns for this whole hand." },
];

export const SCUM_BANTER: ReadonlyArray<{ id: ScumBanterId; text: string }> = [
  { id: "pay_tax", text: "Pay your tax!" },
  { id: "bow_master", text: "Bow to Master!" },
  { id: "clear_floor", text: "Sweep the table!" },
  { id: "who_drop_two", text: "Who dropped 2?!" },
  { id: "revolution", text: "Revolution!" },
  { id: "next_master", text: "Next hand na me!" },
  { id: "hold_am", text: "Omo, hold am!" },
  { id: "sharp", text: "Sharp play!" },
];

const BANTER_MAP = new Map<string, string>(SCUM_BANTER.map((b) => [b.id, b.text]));

export function banterText(id: string): string | null {
  return BANTER_MAP.get(id) ?? null;
}

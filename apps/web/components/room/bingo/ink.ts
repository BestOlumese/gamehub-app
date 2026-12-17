export type BiroInkId = "blue" | "red" | "black" | "green";

export interface BiroInk {
  id: BiroInkId;
  label: string;
  stroke: string;
  soft: string;
  ring: string;
}

export const BIRO_INKS: ReadonlyArray<BiroInk> = [
  {
    id: "blue",
    label: "Blue biro",
    stroke: "#1E56B5",
    soft: "#EDF3FC",
    ring: "rgba(30, 86, 181, 0.25)",
  },
  {
    id: "red",
    label: "Red biro",
    stroke: "#C43227",
    soft: "#FCEEED",
    ring: "rgba(196, 50, 39, 0.25)",
  },
  {
    id: "black",
    label: "Black biro",
    stroke: "#18202B",
    soft: "#EEF1F5",
    ring: "rgba(24, 32, 43, 0.22)",
  },
  {
    id: "green",
    label: "Green biro",
    stroke: "#0A7B4C",
    soft: "#E6F5EE",
    ring: "rgba(10, 123, 76, 0.25)",
  },
];

const KEY = "gh.bingo.ink";

export function readStoredInk(): BiroInkId {
  if (typeof window === "undefined") return "blue";
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === "blue" || raw === "red" || raw === "black" || raw === "green") return raw;
  } catch {
    // ignore storage restriction
  }
  return "blue";
}

export function writeStoredInk(id: BiroInkId): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, id);
  } catch {
    // ignore storage restriction
  }
}

export function getInk(id: BiroInkId): BiroInk {
  return (
    BIRO_INKS.find((x) => x.id === id) ?? {
      id: "blue",
      label: "Blue biro",
      stroke: "#1E56B5",
      soft: "#EDF3FC",
      ring: "rgba(30, 86, 181, 0.25)",
    }
  );
}

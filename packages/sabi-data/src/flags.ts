// Compact pure-geometric SVG flag recipes (browser-safe, zero external images, CC0 shapes).
// Rendered in a 3:2 viewBox ("0 0 90 60").

export type FlagLayer =
  | { t: "h"; c: readonly string[]; w?: readonly number[] } // horizontal stripes
  | { t: "v"; c: readonly string[]; w?: readonly number[] } // vertical stripes
  | { t: "bg"; fill: string }
  | { t: "canton"; fill: string; w?: number; h?: number }
  | { t: "tri"; fill: string; side?: "left" | "right"; border?: string }
  | { t: "circle"; cx: number; cy: number; r: number; fill: string }
  | { t: "cross"; fill: string; w?: number; offset?: number; border?: string; bw?: number }
  | { t: "plus"; fill: string } // Swiss cross
  | { t: "saltire"; fill: string; w?: number; border?: string; bw?: number }
  | { t: "diag"; fill: string; w?: number; border?: string; bw?: number }
  | { t: "star"; cx: number; cy: number; r: number; fill: string }
  | { t: "diamond"; fill: string };

export const FLAG_RECIPES: Record<string, readonly FlagLayer[]> = {
  // Africa
  NG: [{ t: "v", c: ["#008751", "#FFFFFF", "#008751"] }],
  GH: [
    { t: "h", c: ["#CF0921", "#FCD20F", "#006B3D"] },
    { t: "star", cx: 45, cy: 30, r: 8.5, fill: "#111111" },
  ],
  SN: [
    { t: "v", c: ["#00853F", "#FDEF42", "#E31B23"] },
    { t: "star", cx: 45, cy: 30, r: 8, fill: "#00853F" },
  ],
  CM: [
    { t: "v", c: ["#007A5E", "#CE1126", "#FCD116"] },
    { t: "star", cx: 45, cy: 30, r: 8, fill: "#FCD116" },
  ],
  CI: [{ t: "v", c: ["#F77F00", "#FFFFFF", "#009E60"] }],
  KE: [
    { t: "h", c: ["#111111", "#FFFFFF", "#BB0000", "#FFFFFF", "#006600"], w: [18, 3, 18, 3, 18] },
    { t: "circle", cx: 45, cy: 30, r: 10, fill: "#BB0000" },
  ],
  ZA: [
    { t: "h", c: ["#E03C31", "#FFFFFF", "#001489"], w: [22, 16, 22] },
    { t: "tri", fill: "#111111", border: "#FFB81C" },
    { t: "h", c: ["transparent", "#007749", "transparent"], w: [24, 12, 24] },
  ],
  EG: [
    { t: "h", c: ["#CE1126", "#FFFFFF", "#111111"] },
    { t: "circle", cx: 45, cy: 30, r: 5.5, fill: "#C09300" },
  ],
  MA: [
    { t: "bg", fill: "#C1272D" },
    { t: "star", cx: 45, cy: 30, r: 12, fill: "#006233" },
  ],
  DZ: [
    { t: "v", c: ["#006233", "#FFFFFF"] },
    { t: "circle", cx: 45, cy: 30, r: 11, fill: "#D21034" },
    { t: "circle", cx: 48, cy: 30, r: 8.8, fill: "#FFFFFF" },
    { t: "star", cx: 49, cy: 30, r: 4.5, fill: "#D21034" },
  ],
  TN: [
    { t: "bg", fill: "#E70013" },
    { t: "circle", cx: 45, cy: 30, r: 14, fill: "#FFFFFF" },
    { t: "circle", cx: 45, cy: 30, r: 9.5, fill: "#E70013" },
    { t: "circle", cx: 47.5, cy: 30, r: 7.5, fill: "#FFFFFF" },
    { t: "star", cx: 48.5, cy: 30, r: 4, fill: "#E70013" },
  ],
  ET: [
    { t: "h", c: ["#078930", "#FCDD09", "#DA121A"] },
    { t: "circle", cx: 45, cy: 30, r: 11, fill: "#0F47AF" },
    { t: "star", cx: 45, cy: 30, r: 7.5, fill: "#FCDD09" },
  ],
  TZ: [
    { t: "bg", fill: "#1EB53A" },
    { t: "tri", fill: "#00A3DD", side: "right" },
    { t: "diag", fill: "#111111", w: 14, border: "#FCD116", bw: 20 },
  ],
  RW: [
    { t: "h", c: ["#00A1DE", "#FAD201", "#20603D"], w: [30, 15, 15] },
    { t: "circle", cx: 74, cy: 14, r: 6.5, fill: "#E5BE01" },
  ],
  BJ: [
    { t: "h", c: ["#FCD116", "#E8112D"] },
    { t: "canton", fill: "#008751", w: 36, h: 60 },
  ],
  ML: [{ t: "v", c: ["#14B53A", "#FCD116", "#CE1126"] }],
  GN: [{ t: "v", c: ["#CE1126", "#FCD116", "#009460"] }],
  TD: [{ t: "v", c: ["#002664", "#FECB00", "#C60C30"] }],
  NE: [
    { t: "h", c: ["#E05206", "#FFFFFF", "#0DB02B"] },
    { t: "circle", cx: 45, cy: 30, r: 7, fill: "#E05206" },
  ],
  BW: [
    { t: "h", c: ["#75AADB", "#FFFFFF", "#111111", "#FFFFFF", "#75AADB"], w: [22, 3, 10, 3, 22] },
  ],
  GA: [{ t: "h", c: ["#009E60", "#FCD116", "#3A75C4"] }],
  SL: [{ t: "h", c: ["#1EB53A", "#FFFFFF", "#0072C6"] }],
  GM: [
    { t: "h", c: ["#CE1126", "#FFFFFF", "#0C1C8C", "#FFFFFF", "#3A7728"], w: [20, 3, 14, 3, 20] },
  ],
  TG: [
    { t: "h", c: ["#006A4E", "#FFCE00", "#006A4E", "#FFCE00", "#006A4E"] },
    { t: "canton", fill: "#D21034", w: 36, h: 36 },
    { t: "star", cx: 18, cy: 18, r: 8, fill: "#FFFFFF" },
  ],
  SD: [
    { t: "h", c: ["#D21034", "#FFFFFF", "#111111"] },
    { t: "tri", fill: "#007229" },
  ],
  MG: [
    { t: "h", c: ["#FC3D32", "#007E3A"] },
    { t: "canton", fill: "#FFFFFF", w: 30, h: 60 },
  ],
  MU: [{ t: "h", c: ["#EA2839", "#1A206D", "#FFD500", "#00A551"] }],
  SO: [
    { t: "bg", fill: "#4189DD" },
    { t: "star", cx: 45, cy: 30, r: 12, fill: "#FFFFFF" },
  ],
  // Europe
  FR: [{ t: "v", c: ["#002395", "#FFFFFF", "#ED2939"] }],
  DE: [{ t: "h", c: ["#111111", "#DD0000", "#FFCE00"] }],
  IT: [{ t: "v", c: ["#009246", "#FFFFFF", "#CE2B37"] }],
  ES: [{ t: "h", c: ["#AA151B", "#F1BF00", "#AA151B"], w: [15, 30, 15] }],
  PT: [
    { t: "v", c: ["#006600", "#FF0000"], w: [36, 54] },
    { t: "circle", cx: 36, cy: 30, r: 10, fill: "#FFCC00" },
  ],
  GB: [
    { t: "bg", fill: "#012169" },
    { t: "saltire", fill: "#C8102E", w: 7, border: "#FFFFFF", bw: 13 },
    { t: "cross", fill: "#C8102E", w: 10, border: "#FFFFFF", bw: 17 },
  ],
  NL: [{ t: "h", c: ["#AE1C28", "#FFFFFF", "#21468B"] }],
  BE: [{ t: "v", c: ["#111111", "#FDDA24", "#EF3340"] }],
  IE: [{ t: "v", c: ["#169B62", "#FFFFFF", "#FF883E"] }],
  SE: [
    { t: "bg", fill: "#006AA7" },
    { t: "cross", fill: "#FECC00", w: 10, offset: -10 },
  ],
  NO: [
    { t: "bg", fill: "#BA0C2F" },
    { t: "cross", fill: "#00205B", w: 8, offset: -10, border: "#FFFFFF", bw: 14 },
  ],
  DK: [
    { t: "bg", fill: "#C60C30" },
    { t: "cross", fill: "#FFFFFF", w: 9, offset: -10 },
  ],
  FI: [
    { t: "bg", fill: "#FFFFFF" },
    { t: "cross", fill: "#003580", w: 11, offset: -10 },
  ],
  CH: [
    { t: "bg", fill: "#D52B1E" },
    { t: "plus", fill: "#FFFFFF" },
  ],
  PL: [{ t: "h", c: ["#FFFFFF", "#DC143C"] }],
  UA: [{ t: "h", c: ["#005BBB", "#FFD500"] }],
  AT: [{ t: "h", c: ["#ED2939", "#FFFFFF", "#ED2939"] }],
  HU: [{ t: "h", c: ["#CD2A3E", "#FFFFFF", "#436F4D"] }],
  RO: [{ t: "v", c: ["#002B7F", "#FCD116", "#CE1126"] }],
  GR: [
    {
      t: "h",
      c: [
        "#0D5EAF",
        "#FFFFFF",
        "#0D5EAF",
        "#FFFFFF",
        "#0D5EAF",
        "#FFFFFF",
        "#0D5EAF",
        "#FFFFFF",
        "#0D5EAF",
      ],
    },
    { t: "canton", fill: "#0D5EAF", w: 34, h: 33 },
    { t: "cross", fill: "#FFFFFF", w: 6, offset: -28 },
  ],
  CZ: [
    { t: "h", c: ["#FFFFFF", "#D7141A"] },
    { t: "tri", fill: "#11457E" },
  ],
  RU: [{ t: "h", c: ["#FFFFFF", "#0039A6", "#D52B1E"] }],
  TR: [
    { t: "bg", fill: "#E30A17" },
    { t: "circle", cx: 36, cy: 30, r: 13, fill: "#FFFFFF" },
    { t: "circle", cx: 40, cy: 30, r: 10.4, fill: "#E30A17" },
    { t: "star", cx: 52, cy: 30, r: 6, fill: "#FFFFFF" },
  ],
  // Americas
  US: [
    {
      t: "h",
      c: [
        "#B22234",
        "#FFFFFF",
        "#B22234",
        "#FFFFFF",
        "#B22234",
        "#FFFFFF",
        "#B22234",
        "#FFFFFF",
        "#B22234",
        "#FFFFFF",
        "#B22234",
        "#FFFFFF",
        "#B22234",
      ],
    },
    { t: "canton", fill: "#3C3B6E", w: 38, h: 32 },
  ],
  CA: [
    { t: "v", c: ["#FF0000", "#FFFFFF", "#FF0000"], w: [22, 46, 22] },
    { t: "star", cx: 45, cy: 30, r: 12, fill: "#FF0000" },
  ],
  MX: [
    { t: "v", c: ["#006847", "#FFFFFF", "#CE1126"] },
    { t: "circle", cx: 45, cy: 30, r: 6.5, fill: "#7A5230" },
  ],
  BR: [
    { t: "bg", fill: "#009B3A" },
    { t: "diamond", fill: "#FEDF00" },
    { t: "circle", cx: 45, cy: 30, r: 12, fill: "#002776" },
  ],
  AR: [
    { t: "h", c: ["#74ACDF", "#FFFFFF", "#74ACDF"] },
    { t: "circle", cx: 45, cy: 30, r: 6.5, fill: "#F6B40E" },
  ],
  JM: [
    { t: "bg", fill: "#009B3A" },
    { t: "tri", fill: "#111111", side: "left" },
    { t: "tri", fill: "#111111", side: "right" },
    { t: "saltire", fill: "#FED100", w: 10 },
  ],
  CO: [{ t: "h", c: ["#FCD116", "#003893", "#CE1126"], w: [30, 15, 15] }],
  PE: [{ t: "v", c: ["#D91023", "#FFFFFF", "#D91023"] }],
  CL: [
    { t: "h", c: ["#FFFFFF", "#D52B1E"] },
    { t: "canton", fill: "#0039A6", w: 30, h: 30 },
    { t: "star", cx: 15, cy: 15, r: 7.5, fill: "#FFFFFF" },
  ],
  // Asia & Oceania
  JP: [
    { t: "bg", fill: "#FFFFFF" },
    { t: "circle", cx: 45, cy: 30, r: 16, fill: "#BC002D" },
  ],
  KR: [
    { t: "bg", fill: "#FFFFFF" },
    { t: "circle", cx: 45, cy: 30, r: 13, fill: "#CD2E3A" },
    { t: "circle", cx: 45, cy: 35, r: 7, fill: "#0047A0" },
  ],
  CN: [
    { t: "bg", fill: "#DE2910" },
    { t: "star", cx: 20, cy: 17, r: 9, fill: "#FFDE00" },
  ],
  IN: [
    { t: "h", c: ["#FF9933", "#FFFFFF", "#138808"] },
    { t: "circle", cx: 45, cy: 30, r: 7, fill: "#000080" },
  ],
  PK: [
    { t: "v", c: ["#FFFFFF", "#01411C"], w: [24, 66] },
    { t: "circle", cx: 56, cy: 30, r: 12, fill: "#FFFFFF" },
    { t: "circle", cx: 60, cy: 27, r: 10.5, fill: "#01411C" },
    { t: "star", cx: 65, cy: 23, r: 4.5, fill: "#FFFFFF" },
  ],
  BD: [
    { t: "bg", fill: "#006A4E" },
    { t: "circle", cx: 41, cy: 30, r: 15, fill: "#F42A41" },
  ],
  ID: [{ t: "h", c: ["#CE1126", "#FFFFFF"] }],
  TH: [
    { t: "h", c: ["#A51931", "#F4F5F8", "#2D2A4A", "#F4F5F8", "#A51931"], w: [10, 10, 20, 10, 10] },
  ],
  VN: [
    { t: "bg", fill: "#DA251D" },
    { t: "star", cx: 45, cy: 30, r: 14, fill: "#FFFF00" },
  ],
  AE: [
    { t: "h", c: ["#00732F", "#FFFFFF", "#111111"] },
    { t: "canton", fill: "#FF0000", w: 24, h: 60 },
  ],
  SA: [
    { t: "bg", fill: "#006C35" },
    { t: "h", c: ["transparent", "#FFFFFF", "transparent"], w: [42, 4, 14] },
  ],
  QA: [{ t: "v", c: ["#FFFFFF", "#8D1B3D"], w: [28, 62] }],
  AU: [
    { t: "bg", fill: "#012169" },
    { t: "canton", fill: "#012169", w: 42, h: 30 },
    { t: "star", cx: 21, cy: 45, r: 7, fill: "#FFFFFF" },
    { t: "star", cx: 68, cy: 22, r: 4.5, fill: "#FFFFFF" },
    { t: "star", cx: 74, cy: 38, r: 4.5, fill: "#FFFFFF" },
    { t: "star", cx: 60, cy: 34, r: 4, fill: "#FFFFFF" },
  ],
};

export const FLAG_CODES = Object.keys(FLAG_RECIPES);

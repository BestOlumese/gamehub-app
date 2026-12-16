// The Naija Plots board: our own spaces, prices and rents (docs/games/property.md). Money is in
// ₦1,000 units. Rents come from our formula, never from another game's table.

export type Group = "clay" | "sky" | "coral" | "sunset" | "palm" | "gold" | "forest" | "royal";
export type City = "LAG" | "ABJ" | "PH" | "IBD" | "ENU" | "KAN";
export type Deck = "gist" | "hustle";

export type Space =
  | { kind: "payday"; name: string }
  | { kind: "police"; name: string }
  | { kind: "owambe"; name: string }
  | { kind: "checkpoint"; name: string }
  | { kind: "plot"; name: string; city: City; group: Group; price: number }
  | { kind: "transport"; name: string; price: number }
  | { kind: "utility"; name: string; price: number }
  | { kind: "tax"; name: string; amount: number }
  | { kind: "card"; name: string; deck: Deck };

const plot = (name: string, city: City, group: Group, price: number): Space => ({
  kind: "plot",
  name,
  city,
  group,
  price,
});
const gist: Space = { kind: "card", name: "Gist", deck: "gist" };
const hustle: Space = { kind: "card", name: "Hustle", deck: "hustle" };
const transport = (name: string): Space => ({ kind: "transport", name, price: 220 });
const utility = (name: string): Space => ({ kind: "utility", name, price: 170 });

export const SPACES: readonly Space[] = [
  { kind: "payday", name: "Payday" },
  plot("Ojo", "LAG", "clay", 80),
  { kind: "tax", name: "Area Levy", amount: 200 },
  plot("Challenge", "IBD", "clay", 90),
  transport("Danfo Park"),
  gist,
  plot("Ikorodu", "LAG", "sky", 120),
  plot("Kubwa", "ABJ", "sky", 130),
  hustle,
  plot("Apata", "IBD", "sky", 150),
  { kind: "police", name: "Police Post" },
  plot("Yaba", "LAG", "coral", 170),
  plot("Woji", "PH", "coral", 180),
  utility("Power Supply"),
  transport("BRT Terminal"),
  plot("Trans-Ekulu", "ENU", "coral", 200),
  plot("Surulere", "LAG", "sunset", 220),
  gist,
  plot("Gwarinpa", "ABJ", "sunset", 230),
  plot("Sabon Gari", "KAN", "sunset", 250),
  { kind: "owambe", name: "Owambe" },
  plot("Gbagada", "LAG", "palm", 270),
  hustle,
  plot("Bodija", "IBD", "palm", 280),
  transport("Rail Station"),
  plot("New GRA", "PH", "palm", 300),
  plot("Magodo GRA", "LAG", "gold", 320),
  utility("Water Board"),
  plot("Independence Layout", "ENU", "gold", 330),
  plot("Nassarawa GRA", "KAN", "gold", 350),
  { kind: "checkpoint", name: "Checkpoint" },
  plot("Lekki Phase 1", "LAG", "forest", 380),
  plot("Old GRA", "PH", "forest", 390),
  gist,
  transport("Airport"),
  plot("Wuse II", "ABJ", "forest", 420),
  { kind: "tax", name: "Diesel Money", amount: 120 },
  plot("Maitama", "ABJ", "royal", 470),
  hustle,
  plot("Banana Island", "LAG", "royal", 520),
];

export const PAYDAY = 0;
export const POLICE_POST = 10;
export const OWAMBE = 20;
export const CHECKPOINT = 30;

export const GROUPS: readonly Group[] = [
  "clay",
  "sky",
  "coral",
  "sunset",
  "palm",
  "gold",
  "forest",
  "royal",
];

/** The cheapest a house can cost in each group (the real price follows the rent: `houseCost`). */
export const BUILD_COST: Record<Group, number> = {
  clay: 40,
  sky: 60,
  coral: 110,
  sunset: 110,
  palm: 160,
  gold: 160,
  forest: 210,
  royal: 210,
};

export const GROUP_COLOUR: Record<Group, string> = {
  clay: "#A0674B",
  sky: "#5BB5E0",
  coral: "#E4717A",
  sunset: "#EE8A2B",
  palm: "#3E9B5F",
  gold: "#D9A520",
  forest: "#1F6F4A",
  royal: "#3B4BA8",
};

export const CITY_NAME: Record<City, string> = {
  LAG: "Lagos",
  ABJ: "Abuja",
  PH: "Port Harcourt",
  IBD: "Ibadan",
  ENU: "Enugu",
  KAN: "Kano",
};

/** Spaces in each group, in board order. */
export const GROUP_SPACES: Record<Group, readonly number[]> = Object.fromEntries(
  GROUPS.map((g) => [g, SPACES.flatMap((s, i) => (s.kind === "plot" && s.group === g ? [i] : []))]),
) as Record<Group, number[]>;

export const CITIES: readonly City[] = ["LAG", "ABJ", "PH", "IBD", "ENU", "KAN"];

/** Plot spaces in each city, in board order (for the City Boss bonus). */
export const CITY_SPACES: Record<City, readonly number[]> = Object.fromEntries(
  CITIES.map((c) => [c, SPACES.flatMap((s, i) => (s.kind === "plot" && s.city === c ? [i] : []))]),
) as Record<City, number[]>;

export const TRANSPORTS: readonly number[] = SPACES.flatMap((s, i) =>
  s.kind === "transport" ? [i] : [],
);
export const UTILITIES: readonly number[] = SPACES.flatMap((s, i) =>
  s.kind === "utility" ? [i] : [],
);

/** Can be owned: plots, transport, utilities. */
export const isOwnable = (i: number) => {
  const k = SPACES[i]?.kind;
  return k === "plot" || k === "transport" || k === "utility";
};
export const priceOf = (i: number): number => {
  const s = SPACES[i];
  return s && (s.kind === "plot" || s.kind === "transport" || s.kind === "utility") ? s.price : 0;
};
export const groupOf = (i: number): Group | null => {
  const s = SPACES[i];
  return s?.kind === "plot" ? s.group : null;
};
export const cityOf = (i: number): City | null => {
  const s = SPACES[i];
  return s?.kind === "plot" ? s.city : null;
};
export const mortgageValue = (i: number) => Math.round(priceOf(i) / 2);

// ---- Signature Naija Plots constants (City Boom, Ajo, Transport Express, Buyout) ----

export type BoomId =
  "lagos" | "abuja" | "ph" | "ibadan" | "enugu" | "kano" | "fuel" | "nepa" | "promo";

export type BoomInfo = {
  id: BoomId;
  title: string;
  detail: string;
  city?: City;
};

/** Board headlines that hit every few rounds under the City Boom rule (last 2 rounds). */
export const BOOMS: readonly BoomInfo[] = [
  { id: "lagos", title: "Detty December", detail: "Lagos plots earn +50% rent", city: "LAG" },
  { id: "abuja", title: "Abuja summit", detail: "Abuja plots earn +50% rent", city: "ABJ" },
  { id: "ph", title: "Oil city rush", detail: "Port Harcourt plots earn +50% rent", city: "PH" },
  { id: "ibadan", title: "Ibadan market week", detail: "Ibadan plots earn +50% rent", city: "IBD" },
  { id: "enugu", title: "Coal City carnival", detail: "Enugu plots earn +50% rent", city: "ENU" },
  { id: "kano", title: "Kano trade fair", detail: "Kano plots earn +50% rent", city: "KAN" },
  { id: "fuel", title: "Fuel scarcity", detail: "Transport spaces pay double" },
  { id: "nepa", title: "NEPA took light", detail: "Utilities collect ₦0" },
  { id: "promo", title: "Building promo", detail: "Houses cost 10% less" },
];

export const boomInfo = (id: BoomId): BoomInfo =>
  BOOMS.find((b) => b.id === id) ?? (BOOMS[0] as BoomInfo);

/** Fare to jump between two transport spaces you own (Transport Express). */
export const EXPRESS_FARE = 20;
/** Contribution into the rotating Ajo pot on each Payday (Ajo / Esusu rule). */
export const AJO_CONTRIB = 50;
/** Opening bid for a buyout challenge on an opponent's unbuilt single plot (1.5× price). */
export const buyoutFloor = (space: number) => Math.round((priceOf(space) * 1.5) / 10) * 10;

// ---- Rents (our formula, docs/games/property.md) ----

/** Base rent as a share of the price. */
export const RENT_PCT = 0.075;
/** Multipliers on the base rent for 1–4 houses and a hotel. */
export const HOUSE_MULTIPLIERS = [5, 14, 32, 42, 52] as const;
/**
 * Rent boost per group, from the balance simulation: Royal is a two-plot group bought late and
 * dear, so it gets a lift. Clay (Ojo and Challenge) stays on the plain 7.5 % formula so the two
 * cheapest starter plots keep the lowest rents on the board (Best, Dec 2026).
 */
export const RENT_FACTOR: Partial<Record<Group, number>> = { royal: 1.5 };
const to5 = (x: number) => Math.round(x / 5) * 5;

/** Base rent of a plot: 7.5 % of the price (times its group's factor), at least ₦6k. */
export function baseRent(space: number): number {
  const sp = SPACES[space];
  if (sp?.kind !== "plot") return 0;
  return Math.max(6, Math.round(sp.price * RENT_PCT * (RENT_FACTOR[sp.group] ?? 1)));
}

/** Rent of a plot with 0–4 houses or a hotel (5); 0 means the unbuilt base rent. */
export function plotRent(space: number, houses: number): number {
  const base = baseRent(space);
  if (houses <= 0) return base;
  return to5(base * (HOUSE_MULTIPLIERS[houses - 1] as number));
}

/**
 * How often each group is landed on, relative to an average space (measured from 400 simulated
 * 4-player games, Oct 2026). Sunset, just after the Police Post, is the busiest; Royal the quietest.
 */
export const LANDING_WEIGHT: Record<Group, number> = {
  clay: 0.85,
  sky: 0.97,
  coral: 1.04,
  sunset: 1.14,
  palm: 1.03,
  gold: 1.01,
  forest: 1.01,
  royal: 0.78,
};

/**
 * A house costs about this many landings' worth of the extra rent it brings (Best, Oct 2026:
 * plots that earn more should take more effort to build, not one flat price).
 */
export const PAYBACK_LANDINGS = 1.3;
const to10 = (x: number) => Math.round(x / 10) * 10;

/**
 * From the balance simulation: Royal plots are bought late and dear, and Clay is a two-plot
 * starter group, so a discount on their houses keeps both worth building.
 */
export const BUILD_FACTOR: Partial<Record<Group, number>> = { clay: 0.8, royal: 0.7 };

/** Each building level costs at least this much more than the one before. */
export const LEVEL_STEP = 1.1;

/**
 * What building level `level` (1–4 houses, 5 = the hotel) costs on this plot: the payback price
 * of the rent it adds, but never less than 10 % over the level before. The third house adds the
 * most rent, so without the step the 4th house and the hotel came out cheaper than it (Best,
 * Oct 2026).
 */
export function houseCost(space: number, level: number): number {
  const sp = SPACES[space];
  if (sp?.kind !== "plot" || level < 1 || level > 5) return 0;
  const before = level === 1 ? plotRent(space, 0) * 2 : plotRent(space, level - 1);
  const extra = plotRent(space, level) - before;
  const payback = Math.max(
    BUILD_COST[sp.group],
    to10(PAYBACK_LANDINGS * extra * LANDING_WEIGHT[sp.group] * (BUILD_FACTOR[sp.group] ?? 1)),
  );
  return level === 1 ? payback : Math.max(payback, to10(houseCost(space, level - 1) * LEVEL_STEP));
}

/** Everything spent building a plot up to `houses` (5 = hotel). */
export function buildingsCost(space: number, houses: number): number {
  let total = 0;
  for (let level = 1; level <= houses; level++) total += houseCost(space, level);
  return total;
}

/**
 * Selling a building back returns 90 % of what that level cost (10 % fee, matching mortgage
 * interest and stopping free build-then-sell tricks; exact whole ₦1k on every house).
 */
export const SELL_RETURN_PCT = 90;
export const sellValue = (space: number, level: number) =>
  Math.round((houseCost(space, level) * SELL_RETURN_PCT) / 100);

/**
 * Actual build price right now: during the Building promo headline, houses are 10 % off (equal to
 * `sellValue`, so buying during a promo and selling later can never generate free cash).
 */
export const effectiveHouseCost = (space: number, level: number, boom?: BoomId | null) =>
  boom === "promo" ? Math.round((houseCost(space, level) * 90) / 100) : houseCost(space, level);

/** Transport rent by how many the owner has (1–4). */
export const transportRent = (owned: number) => (owned > 0 ? 30 * 2 ** (owned - 1) : 0);
/** Utility rent per dice point: one owned ₦5k, both ₦12k. */
export const utilityRate = (owned: number) => (owned >= 2 ? 12 : owned === 1 ? 5 : 0);

/** "₦80k", "₦1.2M", "₦2M" from ₦1,000 units. */
export function naira(k: number): string {
  if (k === 0) return "₦0";
  const sign = k < 0 ? "−" : "";
  const n = Math.abs(k);
  if (n >= 1000) {
    const m = n / 1000;
    return `${sign}₦${Number.isInteger(m) ? m : m.toFixed(m < 10 ? 2 : 1).replace(/0$/, "")}M`;
  }
  return `${sign}₦${n}k`;
}

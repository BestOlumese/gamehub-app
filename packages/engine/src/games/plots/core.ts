// Browser-safe Naija Plots logic (no zod): rents, building and mortgage checks, net worth.
// The full GameDefinition is in ./index.ts. Money in ₦1,000 units.
import type { SeatIndex } from "../../types";
import {
  buildingsCost,
  boomInfo,
  buyoutFloor,
  CITY_SPACES,
  cityOf,
  effectiveHouseCost,
  EXPRESS_FARE,
  sellValue,
  GROUP_SPACES,
  groupOf,
  isOwnable,
  mortgageValue,
  plotRent,
  priceOf,
  SPACES,
  TRANSPORTS,
  transportRent,
  UTILITIES,
  utilityRate,
} from "./board";
import type { PlotsRules } from "./rules";
import type { Auction, Bundle, PlotsState } from "./state";

type S = Pick<
  PlotsState,
  "owner" | "houses" | "mortgaged" | "bank" | "cash" | "out" | "bail" | "detained" | "boom"
>;

/**
 * Did `seat` land on `space` this turn? Their turn, standing there, and they've moved (after the
 * roll, or rolling again after doubles).
 */
export const landedOn = (
  s: Pick<PlotsState, "order" | "turn" | "pos" | "step" | "again">,
  seat: SeatIndex,
  space: number,
) => s.order[s.turn] === seat && s.pos[seat] === space && (s.step !== "roll" || s.again);

export const isActive = (s: Pick<PlotsState, "out">, seat: SeatIndex) => !s.out.includes(seat);
export const activeSeats = (s: Pick<PlotsState, "order" | "out">) =>
  s.order.filter((x) => !s.out.includes(x));
export const turnSeat = (s: Pick<PlotsState, "order" | "turn">) => s.order[s.turn] as SeatIndex;

/**
 * May `seat` build, sell or mortgage now? On your own turn (any step, including while deciding to
 * buy, so you can mortgage to afford a plot), never during an auction; while a debt is being
 * paid, only the debtor, and only to raise cash (sell, mortgage). Decided with Best, Oct 2026.
 */
export function canManageNow(
  s: Pick<PlotsState, "auction" | "debts" | "out" | "places" | "order" | "turn">,
  seat: SeatIndex,
  raising: boolean,
): boolean {
  if (s.places || s.auction || s.out.includes(seat)) return false;
  if (s.debts.length) return raising && s.debts[0]?.from === seat;
  return turnSeat(s) === seat;
}

/** Does `seat` own every plot in this space's group? */
export function ownsGroup(s: Pick<PlotsState, "owner">, space: number, seat: SeatIndex): boolean {
  const g = groupOf(space);
  return !!g && GROUP_SPACES[g].every((i) => s.owner[i] === seat);
}

/** Does `seat` own every plot in this space's city (City Boss bonus)? */
export function ownsCity(s: Pick<PlotsState, "owner">, space: number, seat: SeatIndex): boolean {
  const c = cityOf(space);
  return !!c && CITY_SPACES[c].every((i) => s.owner[i] === seat);
}

/** Actual cash `seat` would pay if they win this auction at `amount` (buyout sellers pay only over list). */
export const bidCost = (
  a: Pick<Auction, "space" | "seller">,
  seat: SeatIndex,
  amount: number,
): number => (a.seller === seat ? Math.max(0, amount - priceOf(a.space)) : amount);

const groupHasBuildings = (s: Pick<PlotsState, "houses">, space: number) => {
  const g = groupOf(space);
  return !!g && GROUP_SPACES[g].some((i) => (s.houses[i] ?? 0) > 0);
};

/** Rent due on landing here (0 if unowned, mortgaged or your own). `dice`: the roll, for utilities. */
export function rentOf(
  s: Pick<PlotsState, "owner" | "houses" | "mortgaged" | "boom">,
  space: number,
  dice: number,
  rules: Pick<PlotsRules, "groupRentMultiplier" | "cityBoss">,
): number {
  const owner = s.owner[space];
  if (owner === null || owner === undefined || s.mortgaged[space]) return 0;
  const sp = SPACES[space];
  if (!sp) return 0;
  const boom = s.boom ? boomInfo(s.boom.id) : null;
  if (sp.kind === "plot") {
    const h = s.houses[space] ?? 0;
    let rent =
      h > 0
        ? plotRent(space, h)
        : plotRent(space, 0) * (ownsGroup(s, space, owner) ? rules.groupRentMultiplier : 1);
    if (rules.cityBoss && ownsCity(s, space, owner)) rent = Math.round(rent * 1.2);
    if (boom?.city === sp.city) rent = Math.round(rent * 1.5);
    return rent;
  }
  if (sp.kind === "transport") {
    let rent = transportRent(TRANSPORTS.filter((i) => s.owner[i] === owner).length);
    if (boom?.id === "fuel") rent *= 2;
    return rent;
  }
  if (sp.kind === "utility") {
    if (boom?.id === "nepa") return 0;
    return dice * utilityRate(UTILITIES.filter((i) => s.owner[i] === owner).length);
  }
  return 0;
}

/** Other unmortgaged transport spaces `seat` can jump to right now via Transport Express. */
export function expressTargets(
  s: Pick<
    PlotsState,
    | "auction"
    | "debts"
    | "out"
    | "places"
    | "order"
    | "turn"
    | "pos"
    | "step"
    | "again"
    | "owner"
    | "mortgaged"
    | "cash"
    | "expressUsed"
  >,
  seat: SeatIndex,
  rules: Pick<PlotsRules, "transportExpress">,
): number[] {
  if (!rules.transportExpress || s.expressUsed || s.step === "buy") return [];
  if (!canManageNow(s, seat, false)) return [];
  const at = s.pos[seat] ?? 0;
  if (!landedOn(s, seat, at) || SPACES[at]?.kind !== "transport") return [];
  if (s.owner[at] !== seat || s.mortgaged[at]) return [];
  if ((s.cash[seat] ?? 0) < EXPRESS_FARE) return [];
  return TRANSPORTS.filter((i) => i !== at && s.owner[i] === seat && !s.mortgaged[i]);
}

/** Buyout challenge details if `seat` can force a buyout auction on the plot they stand on. */
export function canBuyout(
  s: Pick<
    PlotsState,
    | "auction"
    | "debts"
    | "out"
    | "places"
    | "order"
    | "turn"
    | "pos"
    | "step"
    | "again"
    | "owner"
    | "houses"
    | "mortgaged"
    | "cash"
    | "buyoutUsed"
  >,
  seat: SeatIndex,
  rules: Pick<PlotsRules, "buyoutChallenge" | "auctions">,
): { space: number; floor: number } | null {
  if (!rules.buyoutChallenge || !rules.auctions || s.buyoutUsed || s.step !== "manage") return null;
  if (!canManageNow(s, seat, false)) return null;
  const at = s.pos[seat] ?? 0;
  if (!landedOn(s, seat, at) || SPACES[at]?.kind !== "plot") return null;
  const owner = s.owner[at];
  if (owner === null || owner === undefined || owner === seat) return null;
  if (s.mortgaged[at] || (s.houses[at] ?? 0) > 0 || ownsGroup(s, at, owner)) return null;
  const floor = buyoutFloor(at);
  if ((s.cash[seat] ?? 0) < floor) return null;
  return { space: at, floor };
}

/** Why `seat` can't build a house (or hotel) here now, or null if they can. */
export function whyNotBuild(
  s: S & Pick<PlotsState, "order" | "turn" | "pos" | "step" | "again">,
  space: number,
  seat: SeatIndex,
  rules: PlotsRules,
): string | null {
  const g = groupOf(space);
  if (!g || s.owner[space] !== seat) return "Not your plot";
  if (!ownsGroup(s, space, seat)) return "You need the whole group first";
  if (rules.buildOnLanding && !landedOn(s, seat, space))
    return "Only on the plot you landed on this turn";
  if (GROUP_SPACES[g].some((i) => s.mortgaged[i])) return "Unmortgage the group first";
  const h = s.houses[space] ?? 0;
  if (h >= 5) return "It already has a hotel";
  if (rules.evenBuilding && h > Math.min(...GROUP_SPACES[g].map((i) => s.houses[i] ?? 0)))
    return "Build evenly: the others in the group first";
  if (h === 4 ? s.bank.hotels < 1 : s.bank.houses < 1)
    return h === 4 ? "No hotels left in the bank" : "No houses left in the bank";
  if ((s.cash[seat] ?? 0) < effectiveHouseCost(space, h + 1, s.boom?.id)) return "Not enough cash";
  return null;
}

/** Why `seat` can't sell a building here, or null. */
export function whyNotSell(s: S, space: number, seat: SeatIndex, rules: PlotsRules): string | null {
  const g = groupOf(space);
  if (!g || s.owner[space] !== seat) return "Not your plot";
  const h = s.houses[space] ?? 0;
  if (h === 0) return "No buildings here";
  if (rules.evenBuilding && h < Math.max(...GROUP_SPACES[g].map((i) => s.houses[i] ?? 0)))
    return "Sell evenly: the others in the group first";
  return null;
}

/** Why `seat` can't mortgage this space, or null. */
export function whyNotMortgage(s: S, space: number, seat: SeatIndex): string | null {
  if (!isOwnable(space) || s.owner[space] !== seat) return "Not yours";
  if (s.mortgaged[space]) return "Already mortgaged";
  if (groupHasBuildings(s, space)) return "Sell the group's buildings first";
  return null;
}

export const unmortgageCost = (space: number, rules: Pick<PlotsRules, "mortgageInterestPct">) => {
  const mv = mortgageValue(space);
  return mv + Math.ceil((mv * rules.mortgageInterestPct) / 100);
};
export const transferInterest = (space: number, rules: Pick<PlotsRules, "mortgageInterestPct">) =>
  Math.ceil((mortgageValue(space) * rules.mortgageInterestPct) / 100);

export function whyNotUnmortgage(
  s: S,
  space: number,
  seat: SeatIndex,
  rules: PlotsRules,
): string | null {
  if (s.owner[space] !== seat) return "Not yours";
  if (!s.mortgaged[space]) return "Not mortgaged";
  if ((s.cash[seat] ?? 0) < unmortgageCost(space, rules)) return "Not enough cash";
  return null;
}

export { sellValue };

/** Bail cards a seat holds. */
export const bailCount = (s: Pick<PlotsState, "bail">, seat: SeatIndex) =>
  (s.bail.gist === seat ? 1 : 0) + (s.bail.hustle === seat ? 1 : 0);

/**
 * Net worth (docs/games/property.md): cash, unmortgaged plots at price, mortgaged at their
 * mortgage value, houses at build cost, a hotel at 5 × build cost, Bail cards at the fine,
 * less anything owed.
 */
export function netWorth(
  s: S & Pick<PlotsState, "debts">,
  seat: SeatIndex,
  rules: Pick<PlotsRules, "policeFine">,
): number {
  if (s.out.includes(seat)) return 0;
  let w = s.cash[seat] ?? 0;
  for (let i = 0; i < SPACES.length; i++) {
    if (s.owner[i] !== seat) continue;
    w += s.mortgaged[i] ? mortgageValue(i) : priceOf(i);
    const g = groupOf(i);
    if (g) w += buildingsCost(i, s.houses[i] ?? 0);
  }
  w += bailCount(s, seat) * rules.policeFine;
  for (const d of s.debts) if (d.from === seat) w -= d.amount;
  return w;
}

/** Spaces a seat owns, in board order. */
export const plotsOf = (s: Pick<PlotsState, "owner">, seat: SeatIndex) =>
  s.owner.flatMap((o, i) => (o === seat ? [i] : []));

/** Why this bundle can't come from `seat` now, or null. `receiving` lets you grant a pass on a group you're getting in this trade. */
export function whyNotBundle(
  s: S,
  seat: SeatIndex,
  b: Bundle,
  rules?: Pick<PlotsRules, "freePassTrades">,
  receiving: readonly number[] = [],
): string | null {
  if (!Number.isInteger(b.cash) || b.cash < 0) return "Bad cash amount";
  if (b.cash > (s.cash[seat] ?? 0)) return "Not enough cash";
  if (new Set(b.plots).size !== b.plots.length) return "A plot is listed twice";
  for (const p of b.plots) {
    if (s.owner[p] !== seat) return "A plot changed hands";
    if (groupHasBuildings(s, p)) return "Sell the buildings in that group first";
  }
  if (b.bail < 0 || b.bail > bailCount(s, seat)) return "Not enough Bail cards";
  if (b.passes?.length) {
    if (rules && !rules.freePassTrades) return "Free pass trades are off";
    if (b.passes.length > 2) return "At most 2 free pass groups per trade";
    const seen = new Set<string>();
    for (const p of b.passes) {
      if (seen.has(p.group)) return "Same group listed twice";
      seen.add(p.group);
      if (p.count !== 1 && p.count !== 2) return "Bad free pass count";
      const keepsPlot = GROUP_SPACES[p.group].some(
        (i) => (s.owner[i] === seat && !b.plots.includes(i)) || receiving.includes(i),
      );
      if (!keepsPlot) return "You must hold a plot in that group";
    }
  }
  return null;
}

export const emptyBundle = (b: Bundle) =>
  b.cash === 0 && b.plots.length === 0 && b.bail === 0 && !b.passes?.length;

/** Cash a seat could raise right now: every building sold, every free plot mortgaged. */
export function raisable(s: Pick<PlotsState, "owner" | "houses" | "mortgaged">, seat: SeatIndex) {
  let total = 0;
  for (let i = 0; i < SPACES.length; i++) {
    if (s.owner[i] !== seat) continue;
    for (let level = 1; level <= (s.houses[i] ?? 0); level++) total += sellValue(i, level);
    if (!s.mortgaged[i]) total += mortgageValue(i);
  }
  return total;
}

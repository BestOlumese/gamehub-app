// Plain values and types only (no zod), so the browser can import them cheaply.

/** Money is in ₦1,000 units throughout (2000 = ₦2M). */
export type PlotsRules = {
  /** Per action (roll, buy, end turn…), 10–120 s. */
  turnSeconds: number;
  /** "timed": the highest net worth when the clock runs out; "classic": the last player standing. */
  mode: "timed" | "classic";
  timedMinutes: 30 | 45 | 60;
  /** Classic games end by net worth after this many hours, so a room can't run forever. */
  classicCapHours: number;
  startCash: number;
  salary: number;
  doublesRollAgain: boolean;
  threeDoublesToPolice: boolean;
  policeFine: number;
  maxDetainedTurns: number;
  rentWhileDetained: boolean;
  groupRentMultiplier: 1 | 2;
  evenBuilding: boolean;
  houseSupply: number;
  hotelSupply: number;
  /** Paid on top of the mortgage value when you unmortgage (percent). */
  mortgageInterestPct: number;
  /** Receiving a mortgaged plot (trade, bankruptcy): pay the interest at once, or when you unmortgage. */
  mortgageTransferInterest: "immediate" | "on_unmortgage";
  auctions: boolean;
  auctionSecondsPerBid: number;
  minBidIncrement: number;
  trading: boolean;
  /**
   * A bankrupt player's plots: to the player they owed ("creditor", Naija Standard), or always back
   * to the bank to be auctioned ("bank"; the creditor still gets the cash they're owed, as far as it
   * goes). Missing in rooms saved before Oct 2026: "creditor".
   */
  bankruptTo?: "creditor" | "bank";
  /**
   * Build only on the plot you landed on this turn (you still need the whole group). Off in Naija
   * Standard; missing in rooms saved before Oct 2026: off.
   */
  buildOnLanding?: boolean;
  // Signature Naija Plots rules — ON by default in Naija Standard (Dec 2026).
  /** Board headlines every few rounds (Detty December, Fuel scarcity, NEPA, Building promo). */
  cityBoom?: boolean;
  /** Own every plot in a city (e.g. Kano, Enugu, Ibadan) for +20 % rent on those plots. */
  cityBoss?: boolean;
  /** Allow trading 1–2 free rent landings on a colour group alongside cash and plots. */
  freePassTrades?: boolean;
  /** Land on a transport you own (with 2+ owned) → pay ₦20k to jump to another transport you own. */
  transportExpress?: boolean;
  // Wilder optional rules — OFF in Naija Standard, ON in Naija Party (Dec 2026).
  /** Deal 2 random plots to each player at the start (deducting their price from starting cash). */
  quickStart?: boolean;
  /** Rotating Ajo / Esusu pot: ₦50k per Payday into a shared pot paid out in seat order. */
  ajoPot?: boolean;
  /** Land on an opponent's unbuilt single plot → force a buyout auction starting at 1.5× price. */
  buyoutChallenge?: boolean;
  /** Every unowned plot goes straight to an 8 s auction instead of first-land buy. */
  auctionEveryPlot?: boolean;
  // House rules, all off in Naija Standard.
  /** Taxes and card fines go to Owambe; landing there collects them. */
  owambeJackpot: boolean;
  /** Landing exactly on Payday pays double salary. */
  doubleSalaryOnExactLanding: boolean;
};

export const plotsNaija: PlotsRules = {
  turnSeconds: 30,
  mode: "timed",
  timedMinutes: 45,
  classicCapHours: 3,
  startCash: 2000,
  salary: 300,
  doublesRollAgain: true,
  threeDoublesToPolice: true,
  policeFine: 60,
  maxDetainedTurns: 3,
  rentWhileDetained: true,
  groupRentMultiplier: 2,
  evenBuilding: true,
  houseSupply: 32,
  hotelSupply: 12,
  mortgageInterestPct: 10,
  mortgageTransferInterest: "immediate",
  auctions: true,
  auctionSecondsPerBid: 8,
  minBidIncrement: 10,
  trading: true,
  bankruptTo: "creditor",
  buildOnLanding: false,
  cityBoom: true,
  cityBoss: true,
  freePassTrades: true,
  transportExpress: true,
  quickStart: false,
  ajoPot: false,
  buyoutChallenge: false,
  auctionEveryPlot: false,
  owambeJackpot: false,
  doubleSalaryOnExactLanding: false,
};

/** One-tap party preset: all signature and fast-paced Naija Plots rules turned on. */
export const plotsParty: PlotsRules = {
  ...plotsNaija,
  quickStart: true,
  ajoPot: true,
  buyoutChallenge: true,
  auctionEveryPlot: true,
};

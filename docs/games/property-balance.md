# Naija Plots balance report

Generated 2026-12-16 with `BALANCE=500 pnpm vitest run balance` in `packages/engine`: 500 classic games per player count (Medium bots), plus 500 stopped at a 45-minute equivalent. Bands from `games/property.md`. Rents: base 7.5 % × group factor (Royal ×1.5; Clay ×1 so Ojo and Challenge stay the lowest plots), houses ×5/14/32/42, hotel ×52. **House prices follow the rent they add** (1.3 landings' worth × group landing weight; Clay ×0.8, Royal ×0.7), floor = `BUILD_COST` (₦40k Clay, ₦60k–₦210k rest), each level at least 10 % dearer than the one before. Selling a building returns **90 %** (10 % fee).

Group win rate = how often the player who completed that group first went on to win.

| Players | Band | Value | Pass |
|---|---|---|---|
| 2 | Classic median rounds (info) | 102.5 | yes |
| 2 | Winner ≤ 3 × median net worth after a 45-min game (58 turns) (info) | 100.0 % | yes |
| 2 | No group's win rate over 2 × another's | 1.11 | yes |
| 2 | First seat's win rate (fair: 50.0 %) (info) | 43.8 % | yes |
| 2 | Money in play after 30 rounds 0.5×–3× the start | 1.92× | yes |
| 2 | Cash after 15 / 30 rounds (info) | 0.19× / 0.14× | yes |
| 2 | Group win rates (games held) | clay 56.6 % (493), sky 57.2 % (491), coral 55.0 % (489), sunset 60.6 % (492), palm 57.3 % (485), gold 59.0 % (490), forest 61.1 % (488), royal 61.3 % (486) | |
| 4 | Classic median 30–60 rounds | 74.5 | **no** |
| 4 | ≥ 95 % end by bankruptcy within 150 rounds | 93.8 % | **no** |
| 4 | Winner ≤ 3 × median net worth after a 45-min game (72 turns) in ≥ 80 % | 100.0 % | yes |
| 4 | No group's win rate over 2 × another's | 1.90 | yes |
| 4 | First seat's win rate (fair: 25.0 %) (info) | 31.0 % | yes |
| 4 | Money in play after 30 rounds 0.5×–3× the start | 1.70× | yes |
| 4 | Cash after 15 / 30 rounds (info) | 0.39× / 0.27× | yes |
| 4 | Group win rates (games held) | clay 33.1 % (495), sky 56.7 % (497), coral 60.2 % (497), sunset 61.6 % (500), palm 53.8 % (496), gold 63.0 % (494), forest 61.4 % (497), royal 45.6 % (498) | |
| 6 | Classic median rounds (info) | 56.7 | yes |
| 6 | Winner ≤ 3 × median net worth after a 45-min game (86 turns) (info) | 99.4 % | yes |
| 6 | No group's win rate over 2 × another's | 3.91 | **no** |
| 6 | First seat's win rate (fair: 16.7 %) (info) | 19.8 % | yes |
| 6 | Money in play after 30 rounds 0.5×–3× the start | 1.68× | yes |
| 6 | Cash after 15 / 30 rounds (info) | 0.60× / 0.53× | yes |
| 6 | Group win rates (games held) | clay 19.0 % (500), sky 72.0 % (500), coral 68.4 % (500), sunset 74.3 % (498), palm 68.4 % (500), gold 71.5 % (498), forest 72.2 % (497), royal 55.8 % (500) | |
| 8 | Classic median rounds (info) | 46.6 | yes |
| 8 | Winner ≤ 3 × median net worth after a 45-min game (100 turns) (info) | 98.8 % | yes |
| 8 | No group's win rate over 2 × another's | 7.92 | **no** |
| 8 | First seat's win rate (fair: 12.5 %) (info) | 14.4 % | yes |
| 8 | Money in play after 30 rounds 0.5×–3× the start | 1.67× | yes |
| 8 | Cash after 15 / 30 rounds (info) | 0.72× / 0.65× | yes |
| 8 | Group win rates (games held) | clay 10.6 % (500), sky 76.4 % (500), coral 75.4 % (499), sunset 81.4 % (500), palm 77.6 % (500), gold 84.0 % (499), forest 82.5 % (496), royal 66.4 % (500) | |

## History

**Oct 9 (first tuning).**
1. First formula, no bot trading: 2-player games never ended; 4 players median 66 rounds.
2. Bots propose group-completing trades; house rents raised; two-plot groups boosted.
3. Clay ×4, Royal ×2, flat house prices: all bands passed.

**Oct 10 (Best: building was too easy, Banana Island to a hotel at once then ₦4M a landing).**
4. House prices follow the rent they add (1.6 landings), Royal ×1.3: much better comebacks (winner ≤ 3× median in 99.5 % of 4-player games), but Royal too weak (33 %) and 4-player games too long (65 rounds).
5. Payback 1.4, Royal ×1.5: Royal still weak.
6. Royal houses ×0.7, payback 1.3: 4 and 6 players pass; Clay weak with 8 players.
7. Clay houses ×0.75: all bands pass.

**Oct 10 (Best: the 4th house and the hotel cost the same, and less than the 3rd).** The 3rd house adds the biggest rent jump, so its payback price was the highest.
8. Each level at least 10 % dearer than the one before (Banana Island to a hotel ₦2.19M → ₦3.11M): 8 players fail (Clay weak, 2.08). A 5 % step: still 2.05.
9. 10 % step and Clay houses ×0.6: all bands pass (above).

**Dec 16 (Best: Ojo & Challenge were dearer than Ikorodu–Surulere, and selling houses at half was too harsh).**
10. Dropped Clay's artificial ×3 rent boost back to ×1 (`BUILD_COST.clay` ₦40k, `BUILD_FACTOR.clay` ×0.8) so Ojo (₦6k base / ₦310k hotel, ₦390k to hotel) and Challenge (₦7k / ₦365k, ₦460k to hotel) are genuinely the cheapest plots on the board. Raised building sell-back from 50 % to 90 % (10 % fee, matching mortgage interest and exact in whole ₦1k). Trade-off accepted: 4p group ratio stays under 2× (1.90) and 45-min timed spread is 100 %, while 4p classic runs longer (~74.5 rounds vs 56 because players recover 90 % on sales and Clay no longer spikes early) and Clay is naturally a starter group in 6–8p games.

First-seat edge kept as information (Best's choice): rooms pick the first player at random by default.

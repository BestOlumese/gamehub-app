"use client";

import { naira, plotsNaija, plotsParty, type PlotsRules } from "@gamehub/engine/plots";
import { Segmented } from "@gamehub/ui/forms/segmented";
import { PresetStrip, Section, Toggle } from "./rule-controls";

type Props = { rules: PlotsRules; onChange: (r: PlotsRules) => void };

/** Mode and time first, then money, signature Naija rules, play and house rules. */
export function PlotsRulesStep({ rules, onChange }: Props) {
  const norm = { ...plotsNaija, ...rules };
  const standard = JSON.stringify(norm) === JSON.stringify(plotsNaija);
  const party = JSON.stringify(norm) === JSON.stringify(plotsParty);
  const set = <K extends keyof PlotsRules>(k: K, v: PlotsRules[K]) => onChange({ ...norm, [k]: v });
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <PresetStrip standard={standard} onReset={() => onChange(plotsNaija)} />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onChange(plotsNaija)}
            className={`flex-1 rounded-control border px-3 py-2 text-xs font-bold transition-colors ${standard ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface text-ink-2 hover:bg-surface-2"}`}
          >
            Naija Standard
          </button>
          <button
            type="button"
            onClick={() => onChange(plotsParty)}
            className={`flex-1 rounded-control border px-3 py-2 text-xs font-bold transition-colors ${party ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface text-ink-2 hover:bg-surface-2"}`}
          >
            Naija Party (all specials on)
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <Segmented
          label="How it ends"
          value={rules.mode}
          onChange={(v) => set("mode", v)}
          options={[
            { value: "timed" as const, label: "Timed: richest wins" },
            { value: "classic" as const, label: "Last one standing" },
          ]}
        />
        {rules.mode === "timed" ? (
          <Segmented
            label="Game length"
            value={rules.timedMinutes}
            onChange={(v) => set("timedMinutes", v)}
            options={([30, 45, 60] as const).map((m) => ({ value: m, label: `${m} min` }))}
          />
        ) : (
          <p className="px-1 text-sm text-ink-2">
            Ends when everyone else is bankrupt, or after {rules.classicCapHours} hours (then the
            richest wins).
          </p>
        )}
        <Segmented
          label="Time for each action"
          value={rules.turnSeconds}
          onChange={(v) => set("turnSeconds", v)}
          options={[20, 30, 45, 60].map((n) => ({ value: n, label: `${n} s` }))}
        />
      </div>

      <Section title="Money">
        <div className="space-y-4 px-4 py-4">
          <Segmented
            label="Starting cash"
            value={rules.startCash}
            onChange={(v) => set("startCash", v)}
            options={[1500, 2000, 3000].map((n) => ({ value: n, label: naira(n) }))}
          />
          <Segmented
            label="Payday salary"
            value={rules.salary}
            onChange={(v) => set("salary", v)}
            options={[200, 300, 400].map((n) => ({ value: n, label: naira(n) }))}
          />
        </div>
      </Section>

      <Section title="Playing">
        <Toggle
          label="Auctions"
          hint="A plot nobody buys goes to auction; everyone can bid."
          checked={rules.auctions}
          onChange={(v) => set("auctions", v)}
        />
        <Toggle
          label="Trading"
          hint="Swap plots, cash and Bail cards with other players."
          checked={rules.trading}
          onChange={(v) => set("trading", v)}
        />
        <Toggle
          label="Doubles roll again"
          hint="Roll doubles and you go again after your move."
          checked={rules.doublesRollAgain}
          onChange={(v) => set("doublesRollAgain", v)}
        />
        <Toggle
          label="Three doubles: Police Post"
          hint="A third double in a row sends you to the Police Post."
          checked={rules.threeDoublesToPolice}
          onChange={(v) => set("threeDoublesToPolice", v)}
        />
        <Toggle
          label="Build evenly"
          hint="No plot more than one house ahead of the others in its group."
          checked={rules.evenBuilding}
          onChange={(v) => set("evenBuilding", v)}
        />
        <Toggle
          label="Build only where you land"
          hint="Build on a plot only on the turn you land on it. You still need the whole group."
          checked={rules.buildOnLanding ?? false}
          onChange={(v) => set("buildOnLanding", v)}
        />
        <div className="px-4 py-4">
          <Segmented
            label="A bankrupt player's plots go to"
            value={rules.bankruptTo ?? "creditor"}
            onChange={(v) => set("bankruptTo", v)}
            options={[
              { value: "creditor" as const, label: "Who they owe" },
              { value: "bank" as const, label: "The bank (auction)" },
            ]}
          />
          <p className="mt-2 text-sm text-ink-2">
            {(rules.bankruptTo ?? "creditor") === "creditor"
              ? "Go bankrupt owing a player and they get your cash and plots. Owe the bank and your plots are auctioned."
              : "Your plots are always auctioned. A player you owe still gets your cash, up to what you owed."}
          </p>
        </div>
        <Toggle
          label="Rent at the Police Post"
          hint="You still collect rent while you're held there."
          checked={rules.rentWhileDetained}
          onChange={(v) => set("rentWhileDetained", v)}
        />
      </Section>

      <Section title="Naija Plots specials">
        <Toggle
          label="City Boom headlines"
          hint="Board events every few rounds: Detty December, Fuel scarcity, NEPA, Building promo."
          checked={norm.cityBoom ?? true}
          onChange={(v) => set("cityBoom", v)}
        />
        <Toggle
          label="City Boss bonus"
          hint="Own every plot in one city (Kano, Enugu, Ibadan…) for +20% rent on those plots."
          checked={norm.cityBoss ?? true}
          onChange={(v) => set("cityBoss", v)}
        />
        <Toggle
          label="Free pass trades"
          hint="Include 1 or 2 free rent landings on a group when making a trade."
          checked={norm.freePassTrades ?? true}
          onChange={(v) => set("freePassTrades", v)}
        />
        <Toggle
          label="Transport Express"
          hint="Land on your own transport (with 2+ owned) and pay ₦20k to jump to another."
          checked={norm.transportExpress ?? true}
          onChange={(v) => set("transportExpress", v)}
        />
      </Section>

      <Section title="House rules">
        <Toggle
          label="Quick start"
          hint="Deal 2 random plots to each player at kickoff (prices deducted from start cash)."
          checked={norm.quickStart ?? false}
          onChange={(v) => set("quickStart", v)}
        />
        <Toggle
          label="Ajo / Esusu pot"
          hint="₦50k from each Payday goes into a shared pot paid out in turn order."
          checked={norm.ajoPot ?? false}
          onChange={(v) => set("ajoPot", v)}
        />
        <Toggle
          label="Buyout challenge"
          hint="Land on an opponent's unbuilt single plot to force an auction starting at 1.5× price."
          checked={norm.buyoutChallenge ?? false}
          onChange={(v) => set("buyoutChallenge", v)}
        />
        <Toggle
          label="Auction every plot"
          hint="Every unowned plot goes straight to an 8 s auction instead of first-land buy."
          checked={norm.auctionEveryPlot ?? false}
          onChange={(v) => set("auctionEveryPlot", v)}
        />
        <Toggle
          label="Owambe jackpot"
          hint="Taxes and card fines go into a pot. Land on Owambe and it's yours."
          checked={rules.owambeJackpot}
          onChange={(v) => set("owambeJackpot", v)}
        />
        <Toggle
          label="Double salary on Payday"
          hint={`Land exactly on Payday for ${naira(rules.salary * 2)}.`}
          checked={rules.doubleSalaryOnExactLanding}
          onChange={(v) => set("doubleSalaryOnExactLanding", v)}
        />
      </Section>
    </div>
  );
}

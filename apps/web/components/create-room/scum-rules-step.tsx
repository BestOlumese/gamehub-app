"use client";

import { scumChaos, scumDaifugo, scumNaija, scumQuick, type ScumRules } from "@gamehub/engine/scum";
import { Segmented } from "@gamehub/ui/forms/segmented";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { PresetStrip, Section, Toggle } from "./rule-controls";

type Props = { rules: ScumRules; onChange: (r: ScumRules) => void };

const PRESETS: ReadonlyArray<{
  key: string;
  label: string;
  sub: string;
  value: ScumRules;
}> = [
  { key: "naija", label: "Naija Standard", sub: "5 hands · 2s burn · Tax", value: scumNaija },
  { key: "chaos", label: "Hostel Chaos", sub: "Bombs · Rev · Decree · Jokers", value: scumChaos },
  { key: "quick", label: "Quick 3-Hand", sub: "3 hands · 10 s · Auto-swap", value: scumQuick },
  { key: "daifugo", label: "Daifugō Pro", sub: "Rev · 8-Clear · Suit Lock", value: scumDaifugo },
];

const ADVANCED_KEYS: ReadonlyArray<keyof ScumRules> = [
  "decks",
  "jokers",
  "swapMode",
  "firstHandLead",
  "subsequentLead",
  "passMode",
  "twosBurn",
  "revolution",
  "fourKindBomb",
  "eightClear",
  "noPowerFinish",
  "superTwo",
  "equalRankRule",
  "suitLock",
  "hostelFlair",
  "mastersDecree",
];

/** Master & Scum rules sheet: 4 presets, match format, title pack, tax, and expandable house rules. */
export function ScumRulesStep({ rules, onChange }: Props) {
  const norm: ScumRules = { ...scumNaija, ...rules };
  const normJson = JSON.stringify(norm);
  const standard = normJson === JSON.stringify(scumNaija);
  const [moreOpen, setMoreOpen] = useState(false);

  const set = <K extends keyof ScumRules>(k: K, v: ScumRules[K]) => onChange({ ...norm, [k]: v });

  const advancedTweaks = ADVANCED_KEYS.filter((k) => norm[k] !== scumNaija[k]).length;

  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        <PresetStrip standard={standard} onReset={() => onChange(scumNaija)} />
        <div className="grid grid-cols-2 gap-2">
          {PRESETS.map((p) => {
            const active = normJson === JSON.stringify(p.value);
            return (
              <button
                key={p.key}
                type="button"
                aria-pressed={active}
                onClick={() => onChange(p.value)}
                className={`rounded-control border px-3 py-2 text-left transition-colors ${active ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface text-ink hover:bg-surface-2"}`}
              >
                <span className="block text-xs font-bold">{p.label}</span>
                <span className="block text-[11px] text-ink-2">{p.sub}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-4">
        <Segmented
          label="Match format"
          value={norm.matchMode}
          onChange={(v) => set("matchMode", v)}
          options={[
            { value: "points" as const, label: "Points series" },
            { value: "first_to_masters" as const, label: "First to Master ×N" },
          ]}
        />

        {norm.matchMode === "points" ? (
          <Segmented
            label="Hands in match"
            value={norm.hands}
            onChange={(v) => set("hands", v)}
            options={([3, 5, 7] as const).map((h) => ({ value: h, label: `${h} hands` }))}
          />
        ) : (
          <Segmented
            label="Master finishes needed to win"
            value={norm.masterTarget}
            onChange={(v) => set("masterTarget", v)}
            options={([2, 3, 4] as const).map((m) => ({ value: m, label: `${m}× Master` }))}
          />
        )}

        <Segmented
          label="Turn clock"
          value={norm.turnSeconds}
          onChange={(v) => set("turnSeconds", v)}
          options={([10, 15, 20, 30] as const).map((s) => ({ value: s, label: `${s} s` }))}
        />

        <Segmented
          label="Rank titles"
          value={norm.titlePack}
          onChange={(v) => set("titlePack", v)}
          options={[
            { value: "hostel" as const, label: "Naija Hostel" },
            { value: "classic" as const, label: "President" },
            { value: "street" as const, label: "Naija Street" },
          ]}
        />

        <div>
          <Segmented
            label="Card tax swap (between hands)"
            value={norm.taxLevel}
            onChange={(v) => set("taxLevel", v)}
            options={[
              { value: "standard" as const, label: "Standard" },
              { value: "master_only" as const, label: "Top/Bot only" },
              { value: "light" as const, label: "1 card" },
              { value: "off" as const, label: "Off" },
            ]}
          />
          <p className="mt-1.5 px-1 text-xs text-ink-2">
            {norm.taxLevel === "standard"
              ? "Scum gives their highest 2 cards to Master (and Vice Scum swaps 1 with Chief in 5–8p rooms)."
              : norm.taxLevel === "master_only"
                ? "Only Master and Scum exchange 2 cards; middle seats stay untouched."
                : norm.taxLevel === "light"
                  ? "1-card tax swap between Master/Scum (and Chief/Vice Scum in 5–8p rooms)."
                  : "No card swaps between hands."}
          </p>
        </div>
      </div>

      {/* Expandable House Rules & Variations */}
      <div className="rounded-card border border-line bg-surface">
        <button
          type="button"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <SlidersHorizontal size={16} className="shrink-0 text-ink-2" aria-hidden="true" />
            <span className="min-w-0">
              <span className="flex items-center gap-2 text-sm font-bold text-ink">
                House rules &amp; variations
                {advancedTweaks > 0 ? (
                  <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand-strong">
                    {advancedTweaks} custom
                  </span>
                ) : null}
              </span>
              <span className="block text-xs text-ink-2">
                Revolution, 4-Kind Bombs, 8-Clear, Super 2, Power Foul, Suit Lock &amp;
                Master&apos;s Decree
              </span>
            </span>
          </span>
          <ChevronDown
            size={18}
            aria-hidden="true"
            className={`shrink-0 text-ink-2 transition-transform ${moreOpen ? "rotate-180" : ""}`}
          />
        </button>

        {moreOpen ? (
          <div className="space-y-5 border-t border-line bg-paper/50 p-4">
            <Section title="Power plays & hostel twists">
              <Toggle
                label="2s burn the pile"
                hint="Playing a 2 (or 3 during Revolution) instantly clears the table and gives you the lead."
                checked={norm.twosBurn}
                onChange={(v) => set("twosBurn", v)}
              />
              <Toggle
                label="Revolution (4-of-a-kind flips ranks)"
                hint="Drop 4 of a kind to flip rank order upside down (3 becomes king, 2 becomes trash!)."
                checked={norm.revolution}
                onChange={(v) => set("revolution", v)}
              />
              <Toggle
                label="4-of-a-Kind Bomb"
                hint="Four of a kind beats any active trick (even pairs/triples of 2s) and burns immediately."
                checked={norm.fourKindBomb}
                onChange={(v) => set("fourKindBomb", v)}
              />
              <Toggle
                label="8-Clear (Hachi-giri)"
                hint="Playing any 8 immediately burns the pile and gives you the next lead."
                checked={norm.eightClear}
                onChange={(v) => set("eightClear", v)}
              />
              <Toggle
                label="Super 2"
                hint="A single 2 (or 3 in Revolution) beats and clears singles, pairs, and triples."
                checked={norm.superTwo}
                onChange={(v) => set("superTwo", v)}
              />
              <Toggle
                label="No finishing on a power card"
                hint="Emptying your hand on a 2, Joker, or 8-Clear triggers a Power Foul — instant drop to Scum!"
                checked={norm.noPowerFinish}
                onChange={(v) => set("noPowerFinish", v)}
              />
              <Toggle
                label="Suit Lock (Shibari)"
                hint="Two consecutive plays with the same suit(s) lock the trick to those suit(s) until cleared."
                checked={norm.suitLock}
                onChange={(v) => set("suitLock", v)}
              />
              <div className="px-4 py-3.5">
                <Segmented
                  label="Equal-rank matching"
                  value={norm.equalRankRule}
                  onChange={(v) => set("equalRankRule", v)}
                  options={[
                    { value: "off" as const, label: "Strictly higher" },
                    { value: "skip" as const, label: "Skip next" },
                    { value: "skip_burn" as const, label: "Skip + 4-Burn" },
                  ]}
                />
              </div>
            </Section>

            <Section title="Hostel flair & Master's Decree">
              <Toggle
                label="Master's Decree"
                hint="Before Hand 2+, Master picks 1 hand law: Normal, Reverse Ranks, 8s Burn, or 10 s Blitz."
                checked={norm.mastersDecree}
                onChange={(v) => set("mastersDecree", v)}
              />
              <Toggle
                label="Hostel flair & banter"
                hint="Master crown, Scum sweep cue on pile clears, and zero-write hostel banter pills."
                checked={norm.hostelFlair}
                onChange={(v) => set("hostelFlair", v)}
              />
            </Section>

            <Section title="Deck, passing & leads">
              <div className="space-y-3.5 px-4 py-3.5">
                <Segmented
                  label="Deck count"
                  value={norm.decks}
                  onChange={(v) => set("decks", v)}
                  options={[
                    { value: "auto" as const, label: "Auto (2 for 6+p)" },
                    { value: 1 as const, label: "1 deck" },
                    { value: 2 as const, label: "2 decks" },
                  ]}
                />
                <Segmented
                  label="Jokers"
                  value={norm.jokers}
                  onChange={(v) => set("jokers", v)}
                  options={[
                    { value: 0 as const, label: "No Jokers" },
                    { value: 2 as const, label: "2 Jokers (supreme)" },
                  ]}
                />
                <Segmented
                  label="Tax swap speed"
                  value={norm.swapMode}
                  onChange={(v) => set("swapMode", v)}
                  options={[
                    { value: "interactive" as const, label: "Interactive (15 s)" },
                    { value: "auto" as const, label: "Instant Auto-Swap" },
                  ]}
                />
                <Segmented
                  label="Passing rule"
                  value={norm.passMode}
                  onChange={(v) => set("passMode", v)}
                  options={[
                    { value: "hard" as const, label: "Hard (out till clear)" },
                    { value: "soft" as const, label: "Soft (can re-enter)" },
                  ]}
                />
                <Segmented
                  label="Hand 1 opener"
                  value={norm.firstHandLead}
                  onChange={(v) => set("firstHandLead", v)}
                  options={[
                    { value: "three_clubs" as const, label: "Holder of 3♣" },
                    { value: "random" as const, label: "Random starter" },
                  ]}
                />
                <Segmented
                  label="Hand 2+ opener"
                  value={norm.subsequentLead}
                  onChange={(v) => set("subsequentLead", v)}
                  options={[
                    { value: "scum" as const, label: "Scum leads" },
                    { value: "master" as const, label: "Master leads" },
                  ]}
                />
              </div>
            </Section>
          </div>
        ) : null}
      </div>
    </div>
  );
}

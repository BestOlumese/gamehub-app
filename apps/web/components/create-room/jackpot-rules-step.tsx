"use client";

import {
  jackpotChaos,
  jackpotKemps,
  jackpotNaija,
  jackpotQuick,
  type JackpotRules,
} from "@gamehub/engine/jackpot";
import { Segmented } from "@gamehub/ui/forms/segmented";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { PresetStrip, Section, Toggle } from "./rule-controls";

type Props = { rules: JackpotRules; onChange: (r: JackpotRules) => void };

const PRESETS: ReadonlyArray<{
  key: string;
  label: string;
  sub: string;
  value: JackpotRules;
}> = [
  { key: "naija", label: "Naija Standard", sub: "Whot · 5-card relay · 7", value: jackpotNaija },
  { key: "quick", label: "Quick Street", sub: "Fast 8 s · 1-2-3 pass · 4", value: jackpotQuick },
  { key: "kemps", label: "Kemps Center", sub: "Classic 52 · Center 4", value: jackpotKemps },
  { key: "chaos", label: "Boarding Chaos", sub: "2 Wilds · no pass-back", value: jackpotChaos },
];

const ADVANCED_KEYS: ReadonlyArray<keyof JackpotRules> = [
  "customWord",
  "fakeSignSlot",
  "idleFidgets",
  "huddleFrequency",
  "suspectMode",
  "strictSignalOnly",
  "suspectLimit",
  "wrongSuspectCooldown",
  "correctSuspect",
  "wrongSuspect",
  "falseJackpot",
  "doubleJackpot",
  "winOnJackpotOnly",
  "selfJackpot",
  "wildWhot",
  "noPassBack",
  "alternateDirection",
  "shuffleOnRematch",
];

/** Jackpot rules setup: 4 presets, core table flow, and expandable house-rule variations. */
export function JackpotRulesStep({ rules, onChange }: Props) {
  const norm: JackpotRules = { ...jackpotNaija, ...rules };
  const normJson = JSON.stringify(norm);
  const standard = normJson === JSON.stringify(jackpotNaija);
  const [moreOpen, setMoreOpen] = useState(false);

  const set = <K extends keyof JackpotRules>(k: K, v: JackpotRules[K]) =>
    onChange({ ...norm, [k]: v });

  const advancedTweaks = ADVANCED_KEYS.filter((k) => norm[k] !== jackpotNaija[k]).length;

  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        <PresetStrip standard={standard} onReset={() => onChange(jackpotNaija)} />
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
          label="Card deck"
          value={norm.deck}
          onChange={(v) => set("deck", v)}
          options={[
            { value: "whot" as const, label: "Whot Shapes" },
            { value: "classic" as const, label: "Classic 52 Cards" },
          ]}
        />

        <div>
          <Segmented
            label="Card passing flow"
            value={norm.passMode}
            onChange={(v) => set("passMode", v)}
            options={[
              { value: "relay" as const, label: "5-Card Relay" },
              { value: "simultaneous" as const, label: "1-2-3 Pass" },
              { value: "center_swap" as const, label: "Center 4 Swap" },
            ]}
          />
          <p className="mt-1.5 px-1 text-xs text-ink-2">
            {norm.passMode === "relay"
              ? "One player holds 5 cards and passes 1 clockwise at a time (classic Naija parlor style)."
              : norm.passMode === "simultaneous"
                ? "Everyone picks 1 card secretly, then all cards pass together on the beat."
                : "4 face-up cards sit in the middle. Swap 1 from your hand or vote to flush the pool."}
          </p>
        </div>

        <Segmented
          label="Winning target"
          value={norm.targetScore}
          onChange={(v) => set("targetScore", v)}
          options={[
            { value: 4 as const, label: "4 pts (Quick)" },
            { value: 5 as const, label: "5 pts" },
            { value: 7 as const, label: "J-A-C-K-P-O-T (7)" },
          ]}
        />

        <Segmented
          label="Pass clock"
          value={norm.turnSeconds}
          onChange={(v) => set("turnSeconds", v)}
          options={([6, 8, 10, 15] as const).map((n) => ({ value: n, label: `${n} s` }))}
        />

        <Segmented
          label="Secret signal pool"
          value={norm.signalPool}
          onChange={(v) => set("signalPool", v)}
          options={[
            { value: "all" as const, label: "All 3 types" },
            { value: "tells_banter" as const, label: "Tells + Banter" },
            { value: "tells_only" as const, label: "Avatar only" },
          ]}
        />

        <div>
          <Segmented
            label="Partner pairing"
            value={norm.randomPairs ? "random" : "pick"}
            onChange={(v) => set("randomPairs", v === "random")}
            options={[
              { value: "pick" as const, label: "Pick in lobby" },
              { value: "random" as const, label: "Random pairs" },
            ]}
          />
          <p className="mt-1.5 px-1 text-xs text-ink-2">
            {norm.randomPairs
              ? "Seats shuffle automatically into fresh opposite pairs when the host hits Start."
              : "Tap seats or swap in the lobby to pair up — partners always sit opposite each other."}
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
                Strict suspect, penalties, wild cards, huddles, bluffs &amp; rematch shuffle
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
            <Section title="Signals & partner huddle">
              <Toggle
                label="Custom code word"
                hint="Pairs can type their own short Naija code word in the private huddle."
                checked={norm.customWord}
                onChange={(v) => set("customWord", v)}
              />
              <Toggle
                label="Fake / bait sign slot"
                hint="Pick a second decoy sign in the huddle to trap trigger-happy rivals."
                checked={norm.fakeSignSlot}
                onChange={(v) => set("fakeSignSlot", v)}
              />
              <Toggle
                label="Subtle idle fidgets"
                hint="Portraits blink naturally so players aren't frozen statues (never fires your real sign)."
                checked={norm.idleFidgets}
                onChange={(v) => set("idleFidgets", v)}
              />
              <div className="px-4 py-3.5">
                <Segmented
                  label="Sign-swap huddle"
                  value={norm.huddleFrequency}
                  onChange={(v) => set("huddleFrequency", v)}
                  options={[
                    { value: "caught" as const, label: "When caught" },
                    { value: "every_round" as const, label: "Every round" },
                    { value: "every_two" as const, label: "Every 2" },
                    { value: "never" as const, label: "Never" },
                  ]}
                />
              </div>
            </Section>

            <Section title="Calling & Suspect rules">
              <div className="space-y-3.5 px-4 py-3.5">
                <Segmented
                  label="Suspect target"
                  value={norm.suspectMode}
                  onChange={(v) => set("suspectMode", v)}
                  options={[
                    { value: "exact_seat" as const, label: "Exact player" },
                    { value: "pair" as const, label: "Whole pair" },
                  ]}
                />
                <Segmented
                  label="Suspect calls per pair / round"
                  value={norm.suspectLimit}
                  onChange={(v) => set("suspectLimit", v)}
                  options={[
                    { value: 1 as const, label: "1" },
                    { value: 2 as const, label: "2" },
                    { value: 0 as const, label: "Unlimited" },
                  ]}
                />
                <Segmented
                  label="Wrong Suspect cooldown"
                  value={norm.wrongSuspectCooldown}
                  onChange={(v) => set("wrongSuspectCooldown", v)}
                  options={[
                    { value: 0 as const, label: "None" },
                    { value: 5 as const, label: "5 s" },
                    { value: -1 as const, label: "Whole round" },
                  ]}
                />
                <Segmented
                  label="Correct Suspect reward"
                  value={norm.correctSuspect}
                  onChange={(v) => set("correctSuspect", v)}
                  options={[
                    { value: "caller_plus" as const, label: "Caller +1" },
                    { value: "caught_minus" as const, label: "Caught −1" },
                    { value: "cut_reset" as const, label: "Cut & deal" },
                  ]}
                />
                <Segmented
                  label="Wrong Suspect penalty"
                  value={norm.wrongSuspect}
                  onChange={(v) => set("wrongSuspect", v)}
                  options={[
                    { value: "caller_minus" as const, label: "Caller −1" },
                    { value: "accused_plus" as const, label: "Rival +1" },
                    { value: "round_lockout" as const, label: "Lockout" },
                  ]}
                />
                <Segmented
                  label="False Jackpot penalty"
                  value={norm.falseJackpot}
                  onChange={(v) => set("falseJackpot", v)}
                  options={[
                    { value: "caller_minus" as const, label: "Caller −1" },
                    { value: "opponents_plus" as const, label: "Rivals +1" },
                  ]}
                />
              </div>
              <Toggle
                label="Strict signal-only Suspect"
                hint="Suspect only catches if the suspected player actually flashed a sign this round."
                checked={norm.strictSignalOnly}
                onChange={(v) => set("strictSignalOnly", v)}
              />
              <Toggle
                label="Double Jackpot (+2)"
                hint="Score +2 letters when both partners hold 4 of a kind at the same time."
                checked={norm.doubleJackpot}
                onChange={(v) => set("doubleJackpot", v)}
              />
              <Toggle
                label="Win on Jackpot only"
                hint="You can't claim the final winning letter from a Suspect call — it must be a real Jackpot."
                checked={norm.winOnJackpotOnly}
                onChange={(v) => set("winOnJackpotOnly", v)}
              />
              <Toggle
                label="Self-Jackpot allowed"
                hint="Casual house rule: lets you shout Jackpot for your own 4-of-a-kind."
                checked={norm.selfJackpot}
                onChange={(v) => set("selfJackpot", v)}
              />
            </Section>

            <Section title="Deck & passing twists">
              <div className="px-4 py-3.5">
                <Segmented
                  label={norm.deck === "whot" ? "Wild Whot (20) cards" : "Wild Joker cards"}
                  value={norm.wildWhot}
                  onChange={(v) => set("wildWhot", v)}
                  options={[
                    { value: 0 as const, label: "None" },
                    { value: 1 as const, label: "1 wild" },
                    { value: 2 as const, label: "2 wilds" },
                  ]}
                />
              </div>
              <Toggle
                label="No immediate pass-back"
                hint="In 5-Card Relay, you cannot immediately pass away the exact card you were just handed."
                checked={norm.noPassBack}
                disabled={norm.passMode !== "relay"}
                onChange={(v) => set("noPassBack", v)}
              />
              <Toggle
                label="Alternate passing direction"
                hint="Swap clockwise and counter-clockwise passing on every new round."
                checked={norm.alternateDirection}
                onChange={(v) => set("alternateDirection", v)}
              />
              <Toggle
                label="Shuffle pairs on rematch"
                hint="Automatically mix everyone into new pairs when you return to the lobby for a rematch."
                checked={norm.shuffleOnRematch}
                onChange={(v) => set("shuffleOnRematch", v)}
              />
            </Section>
          </div>
        ) : null}
      </div>
    </div>
  );
}

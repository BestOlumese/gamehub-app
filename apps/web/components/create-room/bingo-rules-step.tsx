"use client";

import {
  bingoChaos,
  bingoMarathon,
  bingoNaija,
  bingoQuick,
  type BingoRules,
  type BingoTargetLines,
} from "@gamehub/engine/bingo";
import { Segmented } from "@gamehub/ui/forms/segmented";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { PresetStrip, Section, Toggle } from "./rule-controls";

type Props = { rules: BingoRules; onChange: (r: BingoRules) => void };

const PRESETS: ReadonlyArray<{
  key: string;
  label: string;
  sub: string;
  value: BingoRules;
}> = [
  { key: "naija", label: "Naija Standard", sub: "5×5 · 5 lines · 30s prep", value: bingoNaija },
  { key: "quick", label: "Quick 4×4 Blitz", sub: "4×4 · Instant · Auto-win", value: bingoQuick },
  {
    key: "chaos",
    label: "Classroom Chaos",
    sub: "★ Center · Double bonus · Blind",
    value: bingoChaos,
  },
  {
    key: "marathon",
    label: "Big Book 6×6",
    sub: "6×6 · Diagonal req · Bo3",
    value: bingoMarathon,
  },
];

const ADVANCED_KEYS: ReadonlyArray<keyof BingoRules> = [
  "prepMode",
  "prepSeconds",
  "callMode",
  "callerSeconds",
  "shoutMode",
  "tieBreaker",
  "visibility",
  "freeCenter",
  "diagonalRequired",
  "doubleStrikeBonus",
  "reverseOnDouble",
  "banter",
];

/** Paper Bingo rules step: 4 presets, grid/goal/match controls, and expandable schoolyard rules. */
export function BingoRulesStep({ rules, onChange }: Props) {
  const norm: BingoRules = { ...bingoNaija, ...rules };
  const normJson = JSON.stringify(norm);
  const standard = normJson === JSON.stringify(bingoNaija);
  const [moreOpen, setMoreOpen] = useState(false);

  const set = <K extends keyof BingoRules>(k: K, v: BingoRules[K]) => onChange({ ...norm, [k]: v });

  const advancedTweaks = ADVANCED_KEYS.filter((k) => norm[k] !== bingoNaija[k]).length;
  const oddGrid = norm.gridSize % 2 === 1;

  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        <PresetStrip standard={standard} onReset={() => onChange(bingoNaija)} />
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
        <div>
          <Segmented
            label="Paper grid size"
            value={norm.gridSize}
            onChange={(v) =>
              onChange({
                ...norm,
                gridSize: v,
                freeCenter: v % 2 === 1 ? norm.freeCenter : false,
              })
            }
            options={([4, 5, 6, 7] as const).map((n) => ({
              value: n,
              label: `${n}×${n}`,
            }))}
          />
          <p className="mt-1.5 px-1 text-xs text-ink-2">
            {norm.gridSize === 4
              ? "Numbers 1–16 (10 possible lines). Fast 2-minute duels."
              : norm.gridSize === 5
                ? "Classic Nigerian 1–25 sheet (12 possible lines)."
                : norm.gridSize === 6
                  ? "Big exercise book 1–36 (14 possible lines)."
                  : "Mega 1–49 marathon sheet (16 possible lines)."}
          </p>
        </div>

        <Segmented
          label="Lines needed to win"
          value={String(norm.targetLines)}
          onChange={(v) =>
            set("targetLines", (v === "full_house" ? "full_house" : Number(v)) as BingoTargetLines)
          }
          options={[
            { value: "3", label: "3" },
            { value: "4", label: "4" },
            { value: "5", label: "5 (BINGO)" },
            { value: "6", label: "6" },
            { value: "7", label: "7" },
            { value: "full_house", label: "Full" },
          ]}
        />

        <Segmented
          label="Match length"
          value={norm.matchMode}
          onChange={(v) => set("matchMode", v)}
          options={[
            { value: "single" as const, label: "1 round" },
            { value: "bo3" as const, label: "Best of 3" },
            { value: "first_to_3" as const, label: "First to 3" },
            { value: "spell_bingo" as const, label: "5-win BINGO" },
          ]}
        />

        {norm.callMode === "players" ? (
          <Segmented
            label="Turn clock"
            value={norm.turnSeconds}
            onChange={(v) => set("turnSeconds", v)}
            options={([12, 20, 30, 45] as const).map((s) => ({ value: s, label: `${s} s` }))}
          />
        ) : null}
      </div>

      <div className="rounded-card border border-line bg-surface">
        <button
          type="button"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-semibold text-ink hover:bg-surface-2/60"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal size={15} className="text-ink-2" aria-hidden="true" />
            House rules &amp; classroom twists
            {advancedTweaks > 0 ? (
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand-strong">
                {advancedTweaks} custom
              </span>
            ) : null}
          </span>
          <ChevronDown
            size={16}
            className={`text-ink-2 transition-transform ${moreOpen ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>

        {moreOpen ? (
          <div className="space-y-5 border-t border-line px-4 pt-4 pb-5">
            <Section title="Sheet prep & calling">
              <Segmented
                label="Grid setup before Turn 1"
                value={norm.prepMode}
                onChange={(v) => set("prepMode", v)}
                options={[
                  { value: "quick" as const, label: "Quick prep" },
                  { value: "blank" as const, label: "Blank sheet" },
                  { value: "instant" as const, label: "Auto-deal" },
                ]}
              />
              {norm.prepMode !== "instant" ? (
                <Segmented
                  label="Prep timer"
                  value={norm.prepSeconds}
                  onChange={(v) => set("prepSeconds", v)}
                  options={([20, 30, 45, 60] as const).map((s) => ({
                    value: s,
                    label: `${s} s`,
                  }))}
                />
              ) : null}
              <Segmented
                label="Who calls numbers"
                value={norm.callMode}
                onChange={(v) => set("callMode", v)}
                options={[
                  { value: "players" as const, label: "Players take turns" },
                  { value: "random_caller" as const, label: "Random caller" },
                ]}
              />
              {norm.callMode === "random_caller" ? (
                <Segmented
                  label="Caller bell speed"
                  value={norm.callerSeconds}
                  onChange={(v) => set("callerSeconds", v)}
                  options={([2, 4, 6, 8] as const).map((s) => ({
                    value: s,
                    label: `Every ${s} s`,
                  }))}
                />
              ) : null}
            </Section>

            <Section title="Shouting & tiebreakers">
              <Segmented
                label="Winning shout"
                value={norm.shoutMode}
                onChange={(v) => set("shoutMode", v)}
                options={[
                  { value: "button" as const, label: "SHOUT button" },
                  { value: "auto" as const, label: "Instant auto" },
                  { value: "reflex" as const, label: "Reflex race" },
                ]}
              />
              <Segmented
                label="Same-turn tiebreaker"
                value={norm.tieBreaker}
                onChange={(v) => set("tieBreaker", v)}
                options={[
                  { value: "lines_caller_sudden_death" as const, label: "Lines → Caller → SD" },
                  { value: "lines_shared" as const, label: "Shared win" },
                  { value: "sudden_death" as const, label: "Sudden death" },
                  { value: "shout_race" as const, label: "First shout" },
                ]}
              />
              <Segmented
                label="Opponent B-I-N-G-O letters"
                value={norm.visibility}
                onChange={(v) => set("visibility", v)}
                options={[
                  { value: "letters" as const, label: "Live letters" },
                  { value: "blind" as const, label: "Blind (? ? ?)" },
                ]}
              />
            </Section>

            <Section title="Schoolyard twists">
              <Toggle
                label="Free center star (★)"
                hint={
                  oddGrid
                    ? "Middle box starts pre-crossed for faster games."
                    : "Available on odd grids (5×5 and 7×7)."
                }
                checked={oddGrid && norm.freeCenter}
                disabled={!oddGrid}
                onChange={(v) => set("freeCenter", v)}
              />
              <Toggle
                label="Diagonal required"
                hint="Your winning lines must include at least one corner-to-corner diagonal."
                checked={norm.diagonalRequired}
                onChange={(v) => set("diagonalRequired", v)}
              />
              <Toggle
                label="Double strike = call again"
                hint="Finish 2+ lines on your own call to earn an immediate bonus call."
                checked={norm.doubleStrikeBonus}
                onChange={(v) => set("doubleStrikeBonus", v)}
              />
              <Toggle
                label="Reverse turn on double strike"
                hint="A 2+ line intersection flips calling order clockwise ↔ counter-clockwise."
                checked={norm.reverseOnDouble}
                onChange={(v) => set("reverseOnDouble", v)}
              />
              <Toggle
                label="Schoolyard banter"
                hint="Quick one-tap classroom callouts (I'm on B-I-N-G!, Show paper!, E choke!)."
                checked={norm.banter}
                onChange={(v) => set("banter", v)}
              />
            </Section>
          </div>
        ) : null}
      </div>
    </div>
  );
}

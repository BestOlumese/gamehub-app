"use client";

import {
  MOLE_MAP_IDS,
  MOLE_MAPS,
  moleChaos,
  moleDetective,
  moleNaija,
  moleQuick,
  type MoleRules,
} from "@gamehub/engine/mole";
import { Segmented } from "@gamehub/ui/forms/segmented";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { PresetStrip, Section, Toggle } from "./rule-controls";

type Props = { rules: MoleRules; onChange: (r: MoleRules) => void };

const PRESETS: ReadonlyArray<{
  key: string;
  label: string;
  sub: string;
  value: MoleRules;
}> = [
  { key: "naija", label: "Naija Standard", sub: "Compound · Live · Classic", value: moleNaija },
  { key: "chaos", label: "Hostel Chaos", sub: "Hostel · All 4 Roles · Anon", value: moleChaos },
  { key: "quick", label: "Quick Blitz", sub: "Outpost 9 · 3 min · 1-tap", value: moleQuick },
  {
    key: "detective",
    label: "Detective Manor",
    sub: "Manor · 10 s Rounds · Roles",
    value: moleDetective,
  },
];

const ADVANCED_KEYS: ReadonlyArray<keyof MoleRules> = [
  "moles",
  "tasksPerResident",
  "taskStyle",
  "visualTasks",
  "killCooldownSeconds",
  "sabotageCooldownSeconds",
  "discussSeconds",
  "voteSeconds",
  "emergencyBells",
  "confirmEjects",
  "anonymousVotes",
  "chatMode",
  "roleWatchman",
  "roleAmebo",
  "roleGuard",
  "roleCruise",
];

/** The Mole rules sheet: 4 presets, 4 selectable maps, movement mode, and expandable roles & gadgets. */
export function MoleRulesStep({ rules, onChange }: Props) {
  const norm: MoleRules = { ...moleNaija, ...rules };
  const normJson = JSON.stringify(norm);
  const standard = normJson === JSON.stringify(moleNaija);
  const [moreOpen, setMoreOpen] = useState(false);

  const set = <K extends keyof MoleRules>(k: K, v: MoleRules[K]) => onChange({ ...norm, [k]: v });
  const advancedTweaks = ADVANCED_KEYS.filter((k) => norm[k] !== moleNaija[k]).length;

  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        <PresetStrip standard={standard} onReset={() => onChange(moleNaija)} />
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

      {/* 4 selectable architectural maps */}
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Map</legend>
        <div className="grid grid-cols-2 gap-2">
          {MOLE_MAP_IDS.map((id) => {
            const m = MOLE_MAPS[id];
            const active = norm.map === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => set("map", id)}
                className={`rounded-control border px-3 py-2 text-left transition-colors ${active ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface text-ink hover:bg-surface-2"}`}
              >
                <span className="flex items-center gap-1.5 text-xs font-bold">
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: m.accent }}
                    aria-hidden="true"
                  />
                  {m.name}
                </span>
                <span className="mt-0.5 block text-[11px] text-ink-2">{m.subtitle}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-4">
        <div>
          <Segmented
            label="Movement pace"
            value={norm.moveMode}
            onChange={(v) => set("moveMode", v)}
            options={[
              { value: "live" as const, label: "Live walking" },
              { value: "simultaneous" as const, label: "10 s rounds" },
            ]}
          />
          <p className="mt-1.5 px-1 text-xs text-ink-2">
            {norm.moveMode === "live"
              ? "Tap adjacent rooms freely in real time (1.5 s step cooldown)."
              : "Everyone secretly locks 1 move or action every 10 s, then all resolve at once."}
          </p>
        </div>

        <Segmented
          label="Moles in the room"
          value={String(norm.moles)}
          onChange={(v) => set("moles", v === "auto" ? "auto" : (Number(v) as 1 | 2))}
          options={[
            { value: "auto", label: "Auto (1 / 2)" },
            { value: "1", label: "1 Mole" },
            { value: "2", label: "2 Moles" },
          ]}
        />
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
            Special roles, tasks &amp; voting rules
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
            <Section title="Optional special roles">
              <Toggle
                label="Watchman (Sheriff)"
                hint="Can confront 1 suspect in their room. Right call eliminates the Mole; wrong call knocks out the Watchman."
                checked={norm.roleWatchman}
                onChange={(v) => set("roleWatchman", v)}
              />
              <Toggle
                label="Amebo (Detective)"
                hint="Sees fresh directional footprints showing who walked in or out of their room in the last 8 s."
                checked={norm.roleAmebo}
                onChange={(v) => set("roleAmebo", v)}
              />
              <Toggle
                label="Guard (Doctor)"
                hint="Can shield 1 player in their room each round to absorb the next Knock Out."
                checked={norm.roleGuard}
                onChange={(v) => set("roleGuard", v)}
              />
              <Toggle
                label="Cruise (Jester)"
                hint="Solo wildcard! Wins immediately if they trick everyone into voting them out."
                checked={norm.roleCruise}
                onChange={(v) => set("roleCruise", v)}
              />
            </Section>

            <Section title="Tasks & cooldowns">
              <Segmented
                label="Tasks per Resident"
                value={norm.tasksPerResident}
                onChange={(v) => set("tasksPerResident", v)}
                options={([3, 4, 5, 6] as const).map((n) => ({ value: n, label: `${n}` }))}
              />
              <Segmented
                label="Task interaction"
                value={norm.taskStyle}
                onChange={(v) => set("taskStyle", v)}
                options={[
                  { value: "puzzles" as const, label: "Micro-puzzles" },
                  { value: "hold" as const, label: "3 s hold" },
                  { value: "instant" as const, label: "1-tap" },
                ]}
              />
              <Toggle
                label="Visual tasks"
                hint="The map's signature task visibly animates for witnesses in the same room so you can prove innocence."
                checked={norm.visualTasks}
                onChange={(v) => set("visualTasks", v)}
              />
              <Segmented
                label="Knock-Out cooldown"
                value={norm.killCooldownSeconds}
                onChange={(v) => set("killCooldownSeconds", v)}
                options={([12, 15, 20, 25, 30] as const).map((s) => ({
                  value: s,
                  label: `${s} s`,
                }))}
              />
            </Section>

            <Section title="Meetings & chat">
              <Segmented
                label="Discussion time"
                value={norm.discussSeconds}
                onChange={(v) => set("discussSeconds", v)}
                options={([10, 15, 25, 40] as const).map((s) => ({ value: s, label: `${s} s` }))}
              />
              <Segmented
                label="Voting time"
                value={norm.voteSeconds}
                onChange={(v) => set("voteSeconds", v)}
                options={([20, 30, 45] as const).map((s) => ({ value: s, label: `${s} s` }))}
              />
              <Segmented
                label="Emergency bells per player"
                value={norm.emergencyBells}
                onChange={(v) => set("emergencyBells", v)}
                options={([0, 1, 2] as const).map((n) => ({ value: n, label: `${n}` }))}
              />
              <Segmented
                label="Chat privacy"
                value={norm.chatMode}
                onChange={(v) => set("chatMode", v)}
                options={[
                  { value: "meeting_only" as const, label: "Meetings only" },
                  { value: "always" as const, label: "Always on" },
                  { value: "clues_only" as const, label: "Clues only" },
                ]}
              />
              <Toggle
                label="Confirm ejections"
                hint="Reveal whether an ejected player was the Mole or a Resident."
                checked={norm.confirmEjects}
                onChange={(v) => set("confirmEjects", v)}
              />
              <Toggle
                label="Anonymous votes"
                hint="Show vote totals without revealing who voted for whom."
                checked={norm.anonymousVotes}
                onChange={(v) => set("anonymousVotes", v)}
              />
            </Section>
          </div>
        ) : null}
      </div>
    </div>
  );
}

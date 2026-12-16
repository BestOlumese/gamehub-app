"use client";

import {
  sabiBlitz,
  sabiChain,
  sabiKnockout,
  sabiNaija,
  sabiNaijaCulture,
  type SabiCustomQuestion,
  type SabiRules,
} from "@gamehub/engine/sabi";
import { SABI_CLUSTERS, SABI_NICHES } from "@gamehub/sabi-data/niches";
import { Button } from "@gamehub/ui/forms/button";
import { Segmented } from "@gamehub/ui/forms/segmented";
import { Switch } from "@gamehub/ui/forms/switch";
import { ChevronDown, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";

type Props = {
  rules: SabiRules;
  onChange: (r: SabiRules) => void;
};

const PRESETS: ReadonlyArray<{ id: string; label: string; rules: SabiRules }> = [
  { id: "naija", label: "Naija Standard", rules: sabiNaija },
  { id: "culture", label: "Naija & Africa", rules: sabiNaijaCulture },
  { id: "blitz", label: "Party Blitz", rules: sabiBlitz },
  { id: "knockout", label: "Last One Standing", rules: sabiKnockout },
  { id: "chain", label: "Pass the Mic", rules: sabiChain },
];

const TIMES = [10, 15, 20, 30] as const;
const ROUNDS = [3, 5, 8, 12] as const;
const LIVES = [1, 2, 3, 4, 5] as const;

function ToggleRow({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p id={id} className="text-sm font-semibold text-ink">
          {label}
        </p>
        <p className="text-xs text-ink-2">{hint}</p>
      </div>
      <Switch checked={checked} onChange={onChange} labelledBy={id} />
    </div>
  );
}

/** Sabi room rules editor: presets, 4 modes, 38-niche searchable picker, house rules & custom pack. */
export function SabiRulesStep({ rules, onChange }: Props) {
  const [search, setSearch] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [cPrompt, setCPrompt] = useState("");
  const [cAnswer, setCAnswer] = useState("");
  const [cAliases, setCAliases] = useState("");
  const [cBulk, setCBulk] = useState("");

  const set = <K extends keyof SabiRules>(k: K, v: SabiRules[K]) => onChange({ ...rules, [k]: v });
  const isAll = rules.niches.includes("all") || rules.niches.length === 0;
  const query = search.trim().toLowerCase();

  function toggleNiche(id: string) {
    if (isAll) {
      set("niches", [id]);
      return;
    }
    const next = rules.niches.includes(id)
      ? rules.niches.filter((x) => x !== id)
      : [...rules.niches, id];
    set("niches", next.length ? next : ["all"]);
  }

  function toggleCluster(clusterId: string) {
    const ids = SABI_NICHES.filter((n) => n.cluster === clusterId).map((n) => n.id);
    const cur = isAll ? [] : rules.niches;
    const allSelected = ids.every((id) => cur.includes(id));
    const next = allSelected
      ? cur.filter((id) => !ids.includes(id as (typeof ids)[number]))
      : [...new Set([...cur, ...ids])];
    set("niches", next.length ? next : ["all"]);
  }

  function addCustom() {
    const prompt = cPrompt.trim();
    const answer = cAnswer.trim();
    if (prompt.length < 4 || !answer) return;
    const aliases = cAliases
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 8);
    const next: SabiCustomQuestion[] = [
      ...(rules.customQuestions ?? []),
      { prompt, answer, aliases, distractors: [] },
    ].slice(0, 30);
    set("customQuestions", next);
    setCPrompt("");
    setCAnswer("");
    setCAliases("");
  }

  function importBulk() {
    const lines = cBulk
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const added: SabiCustomQuestion[] = [];
    for (const line of lines) {
      const [p = "", a = "", al = ""] = line.split("|").map((x) => x.trim());
      if (p.length >= 4 && a.length >= 1) {
        added.push({
          prompt: p.slice(0, 240),
          answer: a.slice(0, 100),
          aliases: al
            ? al
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean)
                .slice(0, 8)
            : [],
          distractors: [],
        });
      }
    }
    if (!added.length) return;
    set("customQuestions", [...(rules.customQuestions ?? []), ...added].slice(0, 30));
    setCBulk("");
  }

  return (
    <div className="space-y-5">
      {/* Quick presets */}
      <div className="space-y-2">
        <p className="text-sm font-semibold">Preset</p>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => {
            const active =
              rules.mode === p.rules.mode &&
              rules.answerMode === p.rules.answerMode &&
              JSON.stringify(rules.niches) === JSON.stringify(p.rules.niches);
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ ...p.rules, customQuestions: rules.customQuestions })}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${active ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface text-ink-2 hover:border-line-edge hover:text-ink"}`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode */}
      <Segmented
        label="Game mode"
        value={rules.mode}
        onChange={(v) => set("mode", v)}
        options={[
          { value: "hot_seat", label: "Hot Seat" },
          { value: "blitz", label: "Blitz" },
          { value: "elimination", label: "Knockout" },
          { value: "chain", label: "Chain" },
        ]}
      />

      {/* Answer style & autocorrect */}
      {rules.mode !== "chain" ? (
        <Segmented
          label="How players answer"
          value={rules.answerMode}
          onChange={(v) => set("answerMode", v)}
          options={[
            { value: "typed", label: "Type answer" },
            { value: "choice", label: "4 choices" },
            { value: "mixed", label: "Mixed" },
          ]}
        />
      ) : null}

      {rules.answerMode !== "choice" || rules.mode === "chain" ? (
        <Segmented
          label="Autocorrect tolerance"
          value={rules.autocorrect}
          onChange={(v) => set("autocorrect", v)}
          options={[
            { value: "forgiving", label: "Forgiving" },
            { value: "standard", label: "Standard" },
            { value: "strict", label: "Strict" },
          ]}
        />
      ) : null}

      {/* Timer + Rounds / Lives */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">Turn timer</legend>
          <div className="grid grid-cols-4 gap-1.5">
            {TIMES.map((sec) => (
              <button
                key={sec}
                type="button"
                aria-pressed={rules.turnSeconds === sec}
                onClick={() => set("turnSeconds", sec)}
                className={`h-10 rounded-control border text-sm font-bold tabular-nums transition-colors ${rules.turnSeconds === sec ? "border-brand bg-brand-soft/65 text-brand-strong" : "border-line bg-surface text-ink hover:border-line-edge"}`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </fieldset>

        {rules.mode === "elimination" || rules.mode === "chain" ? (
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">Lives per player</legend>
            <div className="grid grid-cols-5 gap-1.5">
              {LIVES.map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={rules.lives === n}
                  onClick={() => set("lives", n)}
                  className={`h-10 rounded-control border text-sm font-bold tabular-nums transition-colors ${rules.lives === n ? "border-brand bg-brand-soft/65 text-brand-strong" : "border-line bg-surface text-ink hover:border-line-edge"}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </fieldset>
        ) : (
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">
              {rules.mode === "blitz" ? "Total questions" : "Rounds per player"}
            </legend>
            <div className="grid grid-cols-4 gap-1.5">
              {ROUNDS.map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={rules.rounds === n}
                  onClick={() => set("rounds", n)}
                  className={`h-10 rounded-control border text-sm font-bold tabular-nums transition-colors ${rules.rounds === n ? "border-brand bg-brand-soft/65 text-brand-strong" : "border-line bg-surface text-ink hover:border-line-edge"}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </fieldset>
        )}
      </div>

      {/* 38-Niche Topic Picker */}
      <div className="space-y-2.5 rounded-card border border-line bg-surface p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-ink">Topics & niches</p>
            <p className="text-xs text-ink-2">
              {isAll
                ? "All Knowledge — every niche mixed together"
                : `${rules.niches.length} selected`}
            </p>
          </div>
          <button
            type="button"
            aria-pressed={isAll}
            onClick={() => set("niches", ["all"])}
            className={`rounded-full border px-3 py-1 text-xs font-bold transition-colors ${isAll ? "border-brand bg-brand text-white" : "border-line bg-paper text-ink-2 hover:text-ink"}`}
          >
            All Knowledge
          </button>
        </div>

        <div className="relative">
          <Search
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-2"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search 38 niches (anime, F1, cooking…)"
            aria-label="Search niches"
            className="h-9 w-full rounded-control border border-line bg-paper pr-3 pl-9 text-sm text-ink placeholder:text-ink-2 focus:border-brand focus:outline-none"
          />
        </div>

        <div className="max-h-56 space-y-3 overflow-y-auto pr-1">
          {SABI_CLUSTERS.map((cluster) => {
            const list = SABI_NICHES.filter(
              (n) =>
                n.cluster === cluster.id &&
                (!query ||
                  n.name.toLowerCase().includes(query) ||
                  n.short.toLowerCase().includes(query) ||
                  cluster.name.toLowerCase().includes(query)),
            );
            if (!list.length) return null;
            return (
              <div key={cluster.id} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="eyebrow">{cluster.name}</span>
                  <button
                    type="button"
                    onClick={() => toggleCluster(cluster.id)}
                    className="text-xs font-semibold text-brand-strong hover:underline"
                  >
                    Toggle group
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {list.map((n) => {
                    const active = !isAll && rules.niches.includes(n.id);
                    return (
                      <button
                        key={n.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleNiche(n.id)}
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${active ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-paper text-ink hover:border-line-edge"}`}
                      >
                        {n.short}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Collapsible House Rules & Power-ups */}
      <div className="rounded-card border border-line bg-surface">
        <button
          type="button"
          onClick={() => setMoreOpen((o) => !o)}
          className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-bold text-ink"
          aria-expanded={moreOpen}
        >
          <span>House rules &amp; power-ups</span>
          <ChevronDown
            size={18}
            aria-hidden="true"
            className={`text-ink-2 transition-transform ${moreOpen ? "rotate-180" : ""}`}
          />
        </button>
        {moreOpen ? (
          <div className="divide-y divide-line border-t border-line px-4 pb-3">
            <div className="py-3">
              <Segmented
                label="Difficulty curve"
                value={rules.difficulty}
                onChange={(v) => set("difficulty", v)}
                options={[
                  { value: "escalating", label: "Escalating" },
                  { value: "mixed", label: "Mixed" },
                  { value: "easy", label: "Easy" },
                  { value: "medium", label: "Medium" },
                  { value: "hard", label: "Hard" },
                ]}
              />
            </div>
            <div className="py-3">
              <Segmented
                label="Category pick"
                value={rules.categoryPick}
                onChange={(v) => set("categoryPick", v)}
                options={[
                  { value: "off", label: "Random" },
                  { value: "self", label: "Pick own" },
                  { value: "sabotage", label: "Sabotage" },
                ]}
              />
            </div>
            <ToggleRow
              id="sabi-multitry"
              label="Multi-try Panic"
              hint="Keep guessing until time runs out with 'Close!' hints. Turn off for single-shot."
              checked={rules.multiTry}
              onChange={(v) => set("multiTry", v)}
            />
            <ToggleRow
              id="sabi-steal"
              label="Rebound Steal"
              hint="Miss in Hot Seat? Others get 6 s to buzz in and steal 60% points."
              checked={rules.reboundSteal}
              onChange={(v) => set("reboundSteal", v)}
            />
            <ToggleRow
              id="sabi-lifelines"
              label="6 Lifelines"
              hint="4 Choices, Letter Hint, 50/50, +10s, 2× Double Down, and Skip (1 each)."
              checked={rules.lifelines}
              onChange={(v) => set("lifelines", v)}
            />
            <ToggleRow
              id="sabi-streaks"
              label="Streak Fire multipliers"
              hint="1.5× at 2 in a row, 2× at 3, 3× at 5+."
              checked={rules.streaks}
              onChange={(v) => set("streaks", v)}
            />
            <ToggleRow
              id="sabi-wager"
              label="Final Wager showdown"
              hint="Secretly bet up to 50% of your points on one Hard final question."
              checked={rules.finalWager}
              onChange={(v) => set("finalWager", v)}
            />
            <ToggleRow
              id="sabi-chain"
              label="Bonus Chain round"
              hint="Drop a Pass-the-Mic Chain round halfway through Hot Seat."
              checked={rules.bonusChain}
              onChange={(v) => set("bonusChain", v)}
            />
            <ToggleRow
              id="sabi-mixed"
              label="Mixed formats"
              hint="Include SVG Flags, Closest Number/Year, True/False, and Riddles."
              checked={rules.mixedFormats}
              onChange={(v) => set("mixedFormats", v)}
            />
            <ToggleRow
              id="sabi-exam"
              label="Strict Exam anti-tab"
              hint="Auto-forfeit the question if a player switches tabs mid-turn (default only shows a roast badge)."
              checked={rules.strictExam}
              onChange={(v) => set("strictExam", v)}
            />
          </div>
        ) : null}
      </div>

      {/* Host Custom Question Pack Builder */}
      <div className="rounded-card border border-line bg-surface">
        <button
          type="button"
          onClick={() => setCustomOpen((o) => !o)}
          className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-bold text-ink"
          aria-expanded={customOpen}
        >
          <span>
            Custom friend-group questions{" "}
            {rules.customQuestions?.length ? `(${rules.customQuestions.length}/30)` : "(optional)"}
          </span>
          <ChevronDown
            size={18}
            aria-hidden="true"
            className={`text-ink-2 transition-transform ${customOpen ? "rotate-180" : ""}`}
          />
        </button>
        {customOpen ? (
          <div className="space-y-3 border-t border-line p-4">
            <p className="text-xs text-ink-2">
              Add private inside-joke or custom questions for this room (they play first).
            </p>
            <div className="space-y-2">
              <input
                type="text"
                value={cPrompt}
                onChange={(e) => setCPrompt(e.target.value)}
                placeholder="Question (e.g. Who is always late to hangout?)"
                className="h-9 w-full rounded-control border border-line bg-paper px-3 text-sm"
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={cAnswer}
                  onChange={(e) => setCAnswer(e.target.value)}
                  placeholder="Correct answer"
                  className="h-9 rounded-control border border-line bg-paper px-3 text-sm"
                />
                <input
                  type="text"
                  value={cAliases}
                  onChange={(e) => setCAliases(e.target.value)}
                  placeholder="Aliases (comma-separated)"
                  className="h-9 rounded-control border border-line bg-paper px-3 text-sm"
                />
              </div>
              <Button type="button" size="md" variant="secondary" onClick={addCustom}>
                <Plus size={15} aria-hidden="true" /> Add question
              </Button>
            </div>
            <div className="space-y-1.5 border-t border-line pt-3">
              <label htmlFor="sabi-bulk" className="block text-xs font-semibold text-ink-2">
                Or bulk-paste (one per line: Question | Answer | alias1, alias2)
              </label>
              <textarea
                id="sabi-bulk"
                rows={3}
                value={cBulk}
                onChange={(e) => setCBulk(e.target.value)}
                placeholder="Best suya spot in Surulere? | University of Suya | Uni Suya"
                className="w-full rounded-control border border-line bg-paper p-2.5 text-xs"
              />
              <Button type="button" size="md" variant="secondary" onClick={importBulk}>
                Import pasted lines
              </Button>
            </div>
            {rules.customQuestions?.length ? (
              <ul className="max-h-36 space-y-1.5 overflow-y-auto pt-1">
                {rules.customQuestions.map((cq, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-control border border-line bg-paper px-3 py-1.5 text-xs"
                  >
                    <span className="min-w-0 flex-1 truncate">
                      <strong>{cq.prompt}</strong> → {cq.answer}
                    </span>
                    <button
                      type="button"
                      aria-label="Remove custom question"
                      onClick={() =>
                        set(
                          "customQuestions",
                          rules.customQuestions.filter((_, k) => k !== idx),
                        )
                      }
                      className="text-ink-2 hover:text-danger-strong"
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

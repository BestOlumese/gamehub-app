"use client";

import {
  groupHandByRank,
  isPowerRank,
  legalScumPlays,
  parseScumCard,
  pickMatchingSuits,
  rankLabel,
  topNaturalRank,
  validateScumPlay,
  type ScumRules,
  type ScumView,
} from "@gamehub/engine/scum";
import { AlertTriangle, Flame, Minus, Plus, Send, SkipForward, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { scumCardAria, ScumCardView, suitGlyphs } from "./card-view";

type Props = {
  view: ScumView;
  rules: ScumRules;
  onPlay: (cards: string[]) => void;
  onPass: () => void;
};

/**
 * Smart Rank-Grouped Hand + 1-Tap Set Selection:
 * Auto-sorts low→high (reversing in Revolution!), stacks duplicate ranks with ×N badges,
 * dims illegal ranks, and smart-selects the exact count needed on 1 tap!
 */
export function HandTray({ view, rules, onPlay, onPass }: Props) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const myTurn = view.you !== null && view.turn === view.you && view.phase === "play";
  const myPassed = view.you !== null && view.passed.includes(view.you);
  const eightClearActive = rules.eightClear || view.decree === "eight_clear";
  const top = view.pile.at(-1) ?? null;

  // Keep selection strictly in sync with current hand (no setState in effect!)
  const activeSelected = useMemo(
    () => selectedIds.filter((c) => view.myHand.includes(c)),
    [selectedIds, view.myHand],
  );

  const checkCtx = useMemo(
    () => ({
      pile: view.pile,
      revolution: view.revolution,
      lockedSuits: view.lockedSuits,
      mustIncludeThreeClubs: view.mustIncludeThreeClubs,
      rules,
    }),
    [view.pile, view.revolution, view.lockedSuits, view.mustIncludeThreeClubs, rules],
  );

  const groups = useMemo(
    () => groupHandByRank(view.myHand, view.revolution),
    [view.myHand, view.revolution],
  );

  const legalList = useMemo(
    () => (myTurn ? legalScumPlays(view.myHand, checkCtx) : []),
    [myTurn, view.myHand, checkCtx],
  );

  const legalByRank = useMemo(() => {
    const map = new Map<number, string[][]>();
    for (const play of legalList) {
      const r = parseScumCard(play[0] ?? "").rank;
      const arr = map.get(r) ?? [];
      arr.push(play);
      map.set(r, arr);
    }
    return map;
  }, [legalList]);

  const validation = useMemo(
    () =>
      activeSelected.length > 0 ? validateScumPlay(view.myHand, activeSelected, checkCtx) : null,
    [activeSelected, view.myHand, checkCtx],
  );

  const selectedRank =
    activeSelected.length > 0 ? parseScumCard(activeSelected[0] ?? "").rank : null;
  const selectedGroup =
    selectedRank !== null ? (groups.find((g) => g.rank === selectedRank) ?? null) : null;

  // Check if playing activeSelected would trigger a Power-Card Foul!
  const wouldFoul =
    !!validation?.ok &&
    rules.noPowerFinish &&
    activeSelected.length === view.myHand.length &&
    view.handCounts.filter((n) => n > 0).length > 1 &&
    isPowerRank(validation.rank, view.revolution, eightClearActive);

  function pickStack(rank: number) {
    const g = groups.find((x) => x.rank === rank);
    if (!g) return;

    // Tapping an already-selected rank cycles through legal sizes or deselects
    if (selectedRank === rank) {
      const options = legalByRank.get(rank) ?? [];
      if (options.length > 1) {
        const curIdx = options.findIndex((o) => o.length === activeSelected.length);
        if (curIdx >= 0 && curIdx + 1 < options.length) {
          setSelectedIds(options[curIdx + 1] ?? []);
          return;
        }
      }
      setSelectedIds([]);
      return;
    }

    // Smart 1-tap selection:
    if (!top) {
      // Leading: select all copies of that rank (including 3♣ if required!)
      setSelectedIds([...g.cards]);
      return;
    }

    const options = legalByRank.get(rank);
    if (options && options.length > 0) {
      // Prefer exact follow size first (or Super 2 / Bomb if that's what's legal)
      const exact = options.find((o) => o.length === top.count) ?? options[0];
      if (exact) {
        setSelectedIds([...exact]);
        return;
      }
    }

    // Fallback (e.g. pre-selecting while waiting for turn): select up to top.count matching suits
    if (view.lockedSuits && rank !== 16) {
      const matched = pickMatchingSuits(g.cards, view.lockedSuits);
      if (matched) {
        setSelectedIds(matched);
        return;
      }
    }
    setSelectedIds(g.cards.slice(0, Math.min(g.cards.length, top.count)));
  }

  function adjustCount(delta: number) {
    if (!selectedGroup) return;
    const nextCount = Math.max(
      1,
      Math.min(selectedGroup.cards.length, activeSelected.length + delta),
    );
    // Always preserve 3♣ if mustIncludeThreeClubs is active
    if (view.mustIncludeThreeClubs) {
      const threeC = selectedGroup.cards.find((c) => c === "3-C-0" || c === "3-C-1");
      if (threeC) {
        const rest = selectedGroup.cards.filter((c) => c !== threeC);
        setSelectedIds([threeC, ...rest.slice(0, nextCount - 1)]);
        return;
      }
    }
    setSelectedIds(selectedGroup.cards.slice(0, nextCount));
  }

  function toggleSpecificSuit(cardId: string) {
    if (!selectedGroup) return;
    setSelectedIds((prev) => {
      const clean = prev.filter((c) => selectedGroup.cards.includes(c));
      if (clean.includes(cardId)) return clean.filter((c) => c !== cardId);
      return [...clean, cardId];
    });
  }

  function submitPlay() {
    if (!myTurn || !validation?.ok) return;
    const cards = [...activeSelected];
    setSelectedIds([]);
    onPlay(cards);
  }

  const playCtaLabel = (() => {
    if (!validation?.ok) {
      return top ? `Beat ${top.count}× ${rankLabel(top.rank)}` : "Select cards to play";
    }
    const lbl = `${validation.count}× ${rankLabel(validation.rank)}`;
    if (validation.isBomb) return `BOMB ${lbl}!`;
    if (validation.isSuperTwo) return `SUPER ${rankLabel(validation.rank)} BURN!`;
    if (eightClearActive && validation.rank === 8) return `8-CLEAR (${lbl})!`;
    if (
      validation.rank === 16 ||
      (rules.twosBurn && validation.rank === topNaturalRank(view.revolution))
    )
      return `BURN ${lbl}!`;
    return `Play ${lbl}`;
  })();

  const isSpecialPlay =
    !!validation?.ok &&
    (validation.isBomb ||
      validation.isSuperTwo ||
      validation.rank === 16 ||
      (eightClearActive && validation.rank === 8) ||
      (rules.twosBurn && validation.rank === topNaturalRank(view.revolution)));

  return (
    <div className="space-y-2.5">
      {/* Hand header row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-ink">
          <span>Your hand ({view.myHand.length})</span>
          {view.revolution ? (
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-extrabold text-ink">
              3s HIGH
            </span>
          ) : null}
          {view.mustIncludeThreeClubs && myTurn ? (
            <span className="rounded-full bg-(--g-soft) px-2 py-0.5 text-[10px] font-extrabold text-(--g)">
              Include 3♣
            </span>
          ) : null}
        </div>
        <span className="font-semibold text-ink-2">
          {!myTurn
            ? myPassed
              ? "Passed till clear"
              : "Waiting for your turn"
            : top
              ? `Play ${top.count}× higher than ${rankLabel(top.rank)}${view.lockedSuits ? ` (${suitGlyphs(view.lockedSuits)})` : ""}`
              : "You lead — tap any stack"}
        </span>
      </div>

      {/* Grouped rank stacks — crisp & compact even with 17–26 cards on a 360px phone! */}
      <div className="flex flex-wrap items-end justify-center gap-1.5 sm:gap-2">
        {groups.map((g) => {
          const isSelected = selectedRank === g.rank;
          const canPlayRank = !myTurn || legalByRank.has(g.rank);
          const leadCard =
            view.mustIncludeThreeClubs && g.rank === 3
              ? (g.cards.find((c) => c === "3-C-0" || c === "3-C-1") ?? g.cards[0])
              : g.cards[0];
          const selCount = isSelected ? activeSelected.length : 0;

          return (
            <button
              key={g.rank}
              type="button"
              disabled={myTurn && !canPlayRank}
              aria-pressed={isSelected}
              aria-label={`${g.cards.length}× ${g.label}${canPlayRank ? "" : " (cannot beat pile)"}`}
              onClick={() => pickStack(g.rank)}
              className={`relative rounded-[9px] transition-transform duration-(--dur-press) focus-visible:outline-2 focus-visible:outline-brand ${
                isSelected
                  ? "-translate-y-2 ring-2 ring-brand"
                  : canPlayRank
                    ? "cursor-pointer hover:-translate-y-1 active:scale-95"
                    : "cursor-not-allowed"
              }`}
            >
              {/* Subtle stacked-card edge when holding 2+ copies */}
              {g.cards.length > 1 ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-1 left-1 -z-10 h-full w-full rounded-[8px] border border-line-edge bg-surface-2"
                />
              ) : null}

              {leadCard ? (
                <ScumCardView
                  id={leadCard}
                  width={groups.length > 10 ? 48 : 54}
                  selected={isSelected}
                  revolution={view.revolution}
                  eightClear={eightClearActive}
                  muted={myTurn && !canPlayRank}
                />
              ) : null}

              {/* Stack count badge (×2, ×3, ×4) */}
              {g.cards.length > 1 ? (
                <span
                  className={`absolute -top-1.5 -right-1.5 grid min-w-5 place-items-center rounded-full px-1 py-px font-display text-[10px] font-extrabold shadow-sm ${isSelected ? "bg-brand text-white" : "bg-(--g) text-white"}`}
                >
                  {isSelected ? `${selCount}/${g.cards.length}` : `×${g.cards.length}`}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Count / suit fine-tuner when a multi-card rank stack is selected */}
      {selectedGroup && selectedGroup.cards.length > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line bg-paper px-3 py-1.5 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-ink">{selectedGroup.label}s selected:</span>
            <button
              type="button"
              aria-label="Fewer cards"
              disabled={activeSelected.length <= 1}
              onClick={() => adjustCount(-1)}
              className="grid size-7 place-items-center rounded-control border border-line bg-surface text-ink hover:bg-surface-2 disabled:opacity-35"
            >
              <Minus size={13} aria-hidden="true" />
            </button>
            <span className="min-w-6 text-center font-display font-extrabold text-ink tabular-nums">
              {activeSelected.length}
            </span>
            <button
              type="button"
              aria-label="More cards"
              disabled={activeSelected.length >= selectedGroup.cards.length}
              onClick={() => adjustCount(1)}
              className="grid size-7 place-items-center rounded-control border border-line bg-surface text-ink hover:bg-surface-2 disabled:opacity-35"
            >
              <Plus size={13} aria-hidden="true" />
            </button>
          </div>
          {/* Individual suit toggles (handy under Suit Lock!) */}
          <div className="flex items-center gap-1">
            {selectedGroup.cards.map((cid) => {
              const p = parseScumCard(cid);
              const on = activeSelected.includes(cid);
              const label = p.joker ? "★" : suitGlyphs(p.suit);
              return (
                <button
                  key={cid}
                  type="button"
                  aria-pressed={on}
                  aria-label={`Toggle ${scumCardAria(cid)}`}
                  onClick={() => toggleSpecificSuit(cid)}
                  className={`rounded-md border px-2 py-0.5 text-xs font-extrabold transition-colors ${on ? "border-brand bg-brand text-white" : "border-line bg-surface text-ink hover:bg-surface-2"}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Power-Card Foul warning if applicable */}
      {wouldFoul ? (
        <p className="flex items-center gap-1.5 rounded-control border border-danger/40 bg-danger-soft px-3 py-1.5 text-xs font-bold text-danger-strong">
          <AlertTriangle size={14} className="shrink-0" aria-hidden="true" />
          Power-card finish foul! Ending on this card drops you straight to Scum (0 pts).
        </p>
      ) : null}

      {/* Validation reason if selected cards aren't legal */}
      {myTurn && validation && !validation.ok ? (
        <p className="text-center text-xs font-semibold text-danger-strong">{validation.reason}</p>
      ) : null}

      {/* Big thumb-zone PLAY & PASS buttons */}
      <div className="flex items-stretch gap-2">
        <button
          type="button"
          disabled={!myTurn || !validation?.ok}
          onClick={submitPlay}
          className={`flex min-h-11 flex-[1.6] items-center justify-center gap-1.5 rounded-control px-3 font-display text-sm font-extrabold tracking-tight text-white shadow-sm transition-transform active:scale-[0.985] disabled:opacity-40 sm:text-base ${
            isSpecialPlay ? "bg-brand ring-2 ring-accent/60" : "bg-(--g) hover:opacity-95"
          }`}
        >
          {isSpecialPlay ? (
            validation?.isBomb ? (
              <Flame size={16} aria-hidden="true" />
            ) : (
              <Sparkles size={16} aria-hidden="true" />
            )
          ) : (
            <Send size={15} aria-hidden="true" />
          )}
          {playCtaLabel}
        </button>

        <button
          type="button"
          disabled={!myTurn || !top}
          onClick={() => {
            setSelectedIds([]);
            onPass();
          }}
          className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-control border border-line-edge bg-surface px-3 font-display text-sm font-extrabold text-ink transition-colors hover:bg-surface-2 active:scale-[0.985] disabled:opacity-40 sm:text-base"
        >
          <SkipForward size={15} aria-hidden="true" />
          {myPassed ? "Passed" : "Pass"}
        </button>
      </div>
    </div>
  );
}

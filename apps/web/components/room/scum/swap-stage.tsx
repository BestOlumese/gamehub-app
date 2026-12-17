"use client";

import {
  SCUM_DECREES,
  sortScumHand,
  titleForPosition,
  type ScumDecree,
  type ScumRules,
  type ScumView,
} from "@gamehub/engine/scum";
import type { SeatPublic } from "@gamehub/protocol";
import { Button } from "@gamehub/ui/forms/button";
import { ArrowRightLeft, Check, Crown, Gavel } from "lucide-react";
import { useState } from "react";
import { seatName } from "../rps/names";
import { scumCardAria, ScumCardView } from "./card-view";

type Props = {
  view: ScumView;
  rules: ScumRules;
  seats: SeatPublic[];
  secondsLeft: number;
  onReturnTax: (cards: string[], decree?: ScumDecree) => void;
  onSetDecree: (decree: ScumDecree) => void;
};

/**
 * Interactive Tax Exchange & Master's Decree stage between hands.
 * Scum's highest cards already moved server-side; Master/Chief picks return cards cleanly.
 */
export function SwapStage({ view, rules, seats, secondsLeft, onReturnTax, onSetDecree }: Props) {
  const you = view.you;
  const masterSeat = view.prevOrder[0] ?? -1;
  const isMaster = you !== null && you === masterSeat;
  const myReceiveSwap =
    you !== null ? (view.swaps.find((sw) => sw.receiver === you && !sw.done) ?? null) : null;
  const myGaveSwap = you !== null ? (view.swaps.find((sw) => sw.giver === you) ?? null) : null;
  const needsDecreeOnly = isMaster && rules.mastersDecree && !view.decreePicked && !myReceiveSwap;

  const [picked, setPicked] = useState<string[]>([]);
  const [decree, setDecree] = useState<ScumDecree>("normal");

  const validPicked = picked.filter((c) => view.myHand.includes(c));
  const sortedHand = sortScumHand(view.myHand, false);

  function toggleCard(id: string, limit: number) {
    setPicked((prev) => {
      const clean = prev.filter((c) => view.myHand.includes(c));
      if (clean.includes(id)) return clean.filter((c) => c !== id);
      if (clean.length >= limit) return [...clean.slice(1), id];
      return [...clean, id];
    });
  }

  return (
    <div className="mx-auto w-full max-w-xl overflow-hidden rounded-[22px] border border-line bg-surface shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-line bg-(--g-soft) px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-bold text-(--g)">
            <ArrowRightLeft size={13} aria-hidden="true" /> Tax exchange · Hand {view.hand}
          </p>
          <h2 className="mt-0.5 font-display text-lg leading-snug font-extrabold text-ink sm:text-xl">
            {myReceiveSwap
              ? `Pick ${myReceiveSwap.count} ${myReceiveSwap.count === 1 ? "card" : "cards"} to toss back`
              : needsDecreeOnly
                ? "Issue your Master's Decree"
                : myGaveSwap
                  ? "You paid your tax to the throne"
                  : "Waiting for the throne's exchange"}
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-(--g)/30 bg-surface px-3 py-1 font-display text-sm font-extrabold text-ink tabular-nums">
          {Math.max(0, secondsLeft)} s
        </span>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* Case 1: You are Master or Chief returning cards */}
        {myReceiveSwap ? (
          <>
            {myReceiveSwap.receivedCards && myReceiveSwap.receivedCards.length > 0 ? (
              <div className="rounded-card border border-accent/45 bg-accent-soft/75 p-3">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-ink">
                  <Crown size={14} className="text-accent" aria-hidden="true" />
                  Tax received from {seatName(seats, myReceiveSwap.giver)}:
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {myReceiveSwap.receivedCards.map((id) => (
                    <ScumCardView key={id} id={id} width={48} />
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-bold">
                <span className="text-ink">
                  Select {myReceiveSwap.count} {myReceiveSwap.count === 1 ? "card" : "cards"} to
                  send to {seatName(seats, myReceiveSwap.giver)}
                </span>
                <span className="text-brand-strong tabular-nums">
                  {validPicked.length} / {myReceiveSwap.count}
                </span>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5 rounded-card border border-line bg-paper p-2.5">
                {sortedHand.map((id) => {
                  const sel = validPicked.includes(id);
                  const isNewTax = myReceiveSwap.receivedCards?.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={sel}
                      aria-label={`${scumCardAria(id)}${sel ? " (selected to return)" : ""}`}
                      onClick={() => toggleCard(id, myReceiveSwap.count)}
                      className={`relative rounded-[8px] transition-transform duration-(--dur-press) ${sel ? "-translate-y-1.5 ring-2 ring-brand" : "hover:-translate-y-0.5"}`}
                    >
                      <ScumCardView id={id} width={48} selected={sel} />
                      {isNewTax ? (
                        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-full bg-accent px-1.5 py-px text-[8px] font-extrabold text-ink">
                          TAX
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {isMaster && rules.mastersDecree && !view.decreePicked ? (
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-bold text-ink">
                  <Gavel size={13} className="text-(--g)" aria-hidden="true" />
                  Master&apos;s Decree for Hand {view.hand}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {SCUM_DECREES.map((d) => {
                    const active = decree === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setDecree(d.id)}
                        className={`rounded-control border px-3 py-2 text-left transition-colors ${active ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface text-ink hover:bg-surface-2"}`}
                      >
                        <span className="block text-xs font-bold">{d.label}</span>
                        <span className="block text-[11px] text-ink-2">{d.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <Button
              block
              disabled={validPicked.length !== myReceiveSwap.count}
              onClick={() =>
                onReturnTax(
                  validPicked,
                  isMaster && rules.mastersDecree && !view.decreePicked ? decree : undefined,
                )
              }
            >
              Send {myReceiveSwap.count} {myReceiveSwap.count === 1 ? "card" : "cards"} back
            </Button>
          </>
        ) : needsDecreeOnly ? (
          /* Case 2: Tax is off/auto, Master picks Decree only */
          <>
            <div className="grid grid-cols-2 gap-2">
              {SCUM_DECREES.map((d) => {
                const active = decree === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDecree(d.id)}
                    className={`rounded-control border px-3 py-2.5 text-left transition-colors ${active ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface text-ink hover:bg-surface-2"}`}
                  >
                    <span className="block text-xs font-bold">{d.label}</span>
                    <span className="block text-[11px] text-ink-2">{d.hint}</span>
                  </button>
                );
              })}
            </div>
            <Button block onClick={() => onSetDecree(decree)}>
              Enforce decree &amp; start Hand {view.hand}
            </Button>
          </>
        ) : (
          /* Case 3: Scum / Vice Scum / Neutral Citizen / Spectator waiting view */
          <div className="space-y-3">
            {myGaveSwap?.receivedCards && myGaveSwap.receivedCards.length > 0 ? (
              <div className="rounded-card border border-line bg-paper p-3">
                <p className="mb-2 text-xs font-bold text-ink">
                  Your highest {myGaveSwap.count === 1 ? "card" : "cards"} handed to{" "}
                  {seatName(seats, myGaveSwap.receiver)}:
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {myGaveSwap.receivedCards.map((id) => (
                    <ScumCardView key={id} id={id} width={48} />
                  ))}
                </div>
              </div>
            ) : null}

            <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-paper text-xs">
              {view.swaps.map((sw) => {
                const recPos = view.prevOrder.indexOf(sw.receiver);
                const givPos = view.prevOrder.indexOf(sw.giver);
                return (
                  <li
                    key={`${sw.receiver}-${sw.giver}`}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5"
                  >
                    <span className="font-semibold text-ink">
                      {titleForPosition(Math.max(0, givPos), view.players, rules.titlePack)} (
                      {seatName(seats, sw.giver)}) ↔{" "}
                      {titleForPosition(Math.max(0, recPos), view.players, rules.titlePack)} (
                      {seatName(seats, sw.receiver)}) · {sw.count}{" "}
                      {sw.count === 1 ? "card" : "cards"}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${sw.done ? "bg-brand-soft text-brand-strong" : "bg-surface-2 text-ink-2"}`}
                    >
                      {sw.done ? (
                        <>
                          <Check size={11} aria-hidden="true" /> Done
                        </>
                      ) : (
                        "Choosing…"
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

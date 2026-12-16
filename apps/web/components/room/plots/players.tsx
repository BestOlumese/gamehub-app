"use client";

import {
  activeSeats,
  CITIES,
  CITY_NAME,
  CITY_SPACES,
  GROUP_COLOUR,
  groupOf,
  naira,
  netWorth,
  plotsOf,
  SPACES,
  type PlotsRules,
  type PlotsView,
} from "@gamehub/engine/plots";
import type { SeatPublic } from "@gamehub/protocol";
import { Dialog } from "@gamehub/ui/overlays/dialog";
import { Bot, Crown, WifiOff } from "lucide-react";
import { seatName } from "../rps/names";
import { ThinkingRing, TimerRing } from "../timer-ring";
import { Token, TOKEN_NAMES, useTokenOf } from "./tokens";

const SIZE = 30;

/** Everyone's chip above the board: token, name, cash; the player being waited on is lit. */
export function PlayersStrip({
  view,
  rules,
  seats,
  me,
  waiting,
  deadlines,
  turnMs,
  offset,
  cashFlash,
  onPick,
}: {
  view: PlotsView;
  rules: PlotsRules;
  seats: SeatPublic[];
  me: number | null;
  waiting: number[];
  deadlines: Partial<Record<number, number>> | undefined;
  turnMs: number;
  offset: number;
  cashFlash?: Record<number, "gain" | "loss">;
  onPick: (seat: number) => void;
}) {
  const tokenOf = useTokenOf();
  // Area Boss: sole net-worth leader among active players (hidden when tied at start).
  const active = activeSeats(view);
  const worths = active.map((s) => ({ s, w: netWorth(view, s, rules) }));
  worths.sort((a, b) => b.w - a.w);
  const boss =
    worths.length >= 2 && (worths[0]?.w ?? 0) > (worths[1]?.w ?? 0) ? (worths[0]?.s ?? null) : null;
  return (
    <ul
      className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-0.5 [scrollbar-width:none]"
      aria-label="Players"
    >
      {view.order.map((seat) => {
        const info = seats[seat];
        if (!info) return null;
        const out = view.out.includes(seat);
        const active = waiting.includes(seat) && !view.places;
        const due = deadlines?.[seat];
        const bot = info.status === "bot" || !info.userId;
        const name =
          seat === me ? "You" : seatName(seats, seat).replace(/ \((Easy|Medium|Hard)\)$/, "");
        const flash = cashFlash?.[seat];
        const ring =
          flash === "gain"
            ? "border-brand bg-brand-soft/45 ring-2 ring-brand/35"
            : flash === "loss"
              ? "border-danger bg-danger-soft/45 ring-2 ring-danger/35"
              : active
                ? "border-accent ring-2 ring-accent/25"
                : "border-line";
        return (
          <li key={seat} className="shrink-0">
            <button
              type="button"
              onClick={() => onPick(seat)}
              aria-label={`${seatName(seats, seat)}, ${TOKEN_NAMES[tokenOf(seat)]}: ${out ? "bankrupt" : naira(view.cash[seat] ?? 0)}${active ? ", playing now" : ""}`}
              className={`flex items-center gap-1.5 rounded-control border bg-surface py-1 pr-2.5 pl-1 shadow-sm transition-[border-color,background-color,box-shadow] duration-(--dur-turn) hover:border-line-edge ${ring} ${out ? "opacity-45" : ""}`}
            >
              <span
                className="relative shrink-0"
                style={{ width: SIZE, height: SIZE }}
                aria-hidden="true"
              >
                <span className="absolute inset-[3px]">
                  <Token seat={seat} />
                </span>
                {active && due && !bot ? (
                  <TimerRing key={due} endsAt={due} totalMs={turnMs} offset={offset} size={SIZE} />
                ) : active ? (
                  <ThinkingRing size={SIZE} />
                ) : null}
                {info.status === "away" ? (
                  <span className="absolute -top-1 -right-1 rounded-full bg-surface p-px text-ink-2">
                    <WifiOff size={10} />
                  </span>
                ) : info.status === "bot" && info.userId ? (
                  <span className="absolute -top-1 -right-1 rounded-full bg-surface p-px text-ink-2">
                    <Bot size={10} />
                  </span>
                ) : null}
              </span>
              <span className="text-left" aria-hidden="true">
                <span
                  className={`flex max-w-24 items-center gap-1 truncate text-xs leading-tight ${active ? "font-bold" : "font-semibold"}`}
                >
                  <span className="truncate">{name}</span>
                  {boss === seat ? (
                    <Crown
                      size={11}
                      className="shrink-0 text-accent"
                      fill="currentColor"
                      aria-hidden="true"
                    />
                  ) : null}
                </span>
                <span className="block text-xs leading-tight font-semibold text-ink-2 tabular-nums">
                  {out ? "Out" : naira(view.cash[seat] ?? 0)}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** A player's plots, cash and net worth. */
export function PlayerSheet({
  seat,
  view,
  rules,
  seats,
  onPlot,
  onClose,
}: {
  seat: number | null;
  view: PlotsView;
  rules: PlotsRules;
  seats: SeatPublic[];
  onPlot: (space: number) => void;
  onClose: () => void;
}) {
  const tokenOf = useTokenOf();
  if (seat === null) return null;
  const plots = plotsOf(view, seat);
  const cities = rules.cityBoss
    ? CITIES.filter((c) => CITY_SPACES[c].every((i) => view.owner[i] === seat))
    : [];
  const heldPasses = (view.passes ?? []).filter((p) => p.holder === seat && p.left > 0);
  return (
    <Dialog
      open
      onClose={onClose}
      title={seatName(seats, seat)}
      description={`${TOKEN_NAMES[tokenOf(seat)]} · cash ${naira(view.cash[seat] ?? 0)} · net worth ${naira(netWorth(view, seat, rules))}`}
    >
      {cities.length || heldPasses.length ? (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {cities.map((c) => (
            <span
              key={c}
              className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-bold text-brand-strong"
            >
              {CITY_NAME[c]} Boss (+20%)
            </span>
          ))}
          {heldPasses.map((p, k) => (
            <span
              key={`${p.grantor}-${p.group}-${k}`}
              className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-ink"
            >
              {p.left}× free on {seatName(seats, p.grantor)}&apos;s {p.group}
            </span>
          ))}
        </div>
      ) : null}
      {plots.length ? (
        <ul className="grid grid-cols-2 gap-1.5">
          {plots.map((p) => {
            const g = groupOf(p);
            const h = view.houses[p] ?? 0;
            return (
              <li key={p}>
                <button
                  type="button"
                  onClick={() => onPlot(p)}
                  className="flex w-full items-center gap-2 rounded-control border border-line bg-surface px-2.5 py-1.5 text-left text-sm transition-colors hover:border-line-edge hover:bg-paper"
                >
                  <span
                    className="h-6 w-1.5 shrink-0 rounded-full"
                    style={{ background: g ? GROUP_COLOUR[g] : "#8A8E94" }}
                  />
                  <span className="min-w-0 flex-1 truncate font-semibold">{SPACES[p]?.name}</span>
                  <span className="text-xs text-ink-2">
                    {view.mortgaged[p] ? "M" : h === 5 ? "Hotel" : h ? `${h}h` : ""}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-ink-2">No plots yet.</p>
      )}
    </Dialog>
  );
}

"use client";

import {
  PAIR_COLOURS,
  PAIR_NAMES,
  signalInfo,
  teamOf,
  teamSeats,
  type JackpotRules,
  type JackpotView,
} from "@gamehub/engine/jackpot";
import type { SeatPublic } from "@gamehub/protocol";
import { Button } from "@gamehub/ui/forms/button";
import { Dialog } from "@gamehub/ui/overlays/dialog";
import { AlertTriangle, Eye } from "lucide-react";
import { seatName } from "../rps/names";
import { PortraitSvg } from "./portrait-svg";

type Props = {
  open: boolean;
  onClose: () => void;
  view: JackpotView;
  rules: JackpotRules;
  seats: SeatPublic[];
  onAccuse: (targetSeat: number) => void;
};

/** Fast 1-tap Suspect picker: choose the opposing player (or pair) you think holds 4 of a kind. */
export function SuspectSheet({ open, onClose, view, rules, seats, onAccuse }: Props) {
  const myTeam = view.myTeam;
  if (myTeam === null) return null;

  const opponents = seats.filter((s) => teamOf(s.index, view.players) !== myTeam);
  const opposingTeams = Array.from({ length: view.pairs }, (_, t) => t).filter((t) => t !== myTeam);
  const used = view.suspectsUsed[myTeam] ?? 0;
  const remaining = rules.suspectLimit > 0 ? Math.max(0, rules.suspectLimit - used) : null;

  const lastTellBySeat = new Map<number, string>();
  for (const t of view.recentTells) {
    const info = signalInfo(t.signal);
    lastTellBySeat.set(t.seat, t.text ? `"${t.text}"` : info.short);
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Call Suspect!"
      description={
        rules.suspectMode === "pair"
          ? "Pick the rival pair you think has 4 of a kind."
          : "Tap the exact rival holding 4 of a kind."
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-surface-2 px-3.5 py-2 text-xs font-semibold text-ink-2">
          <span>
            Wrong call:{" "}
            <strong className="text-ink">
              {rules.wrongSuspect === "caller_minus"
                ? "Your pair −1"
                : rules.wrongSuspect === "accused_plus"
                  ? "Rival +1"
                  : "Locked for round"}
            </strong>
          </span>
          {remaining !== null ? (
            <span className="font-bold text-ink tabular-nums">
              {remaining} {remaining === 1 ? "call" : "calls"} left
            </span>
          ) : null}
        </div>

        {rules.strictSignalOnly ? (
          <p className="flex items-start gap-2 rounded-control border border-accent/45 bg-accent-soft px-3 py-2 text-xs font-semibold text-ink">
            <AlertTriangle size={15} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
            Strict signal-only is ON: Suspect only catches a player who already signaled this round.
          </p>
        ) : null}

        {rules.suspectMode === "pair" ? (
          <ul className="space-y-2">
            {opposingTeams.map((t) => {
              const [s1, s2] = teamSeats(t, view.players);
              const color = PAIR_COLOURS[t] ?? "#1D4ED8";
              const anySignaled = !!view.signaledThisRound[s1] || !!view.signaledThisRound[s2];
              return (
                <li
                  key={t}
                  className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface p-3"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 font-bold text-ink">
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                      {PAIR_NAMES[t] ?? `Pair ${t + 1}`}
                    </p>
                    <p className="truncate text-xs text-ink-2">
                      {seatName(seats, s1)} &amp; {seatName(seats, s2)}
                    </p>
                    {rules.strictSignalOnly && !anySignaled ? (
                      <p className="mt-0.5 text-[11px] font-semibold text-danger-strong">
                        Neither has signaled yet
                      </p>
                    ) : null}
                  </div>
                  <Button
                    variant="danger"
                    size="md"
                    onClick={() => {
                      onAccuse(s1);
                      onClose();
                    }}
                  >
                    <Eye size={15} aria-hidden="true" /> Accuse
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className="space-y-2">
            {opponents.map((s) => {
              const t = teamOf(s.index, view.players);
              const color = PAIR_COLOURS[t] ?? "#1D4ED8";
              const signaled = !!view.signaledThisRound[s.index];
              const lastTell = lastTellBySeat.get(s.index);
              return (
                <li
                  key={s.index}
                  className="flex items-center gap-3 rounded-card border border-line bg-surface p-2.5"
                >
                  <PortraitSvg seat={s.index} pairColor={color} size={44} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate font-bold text-ink">
                      {seatName(seats, s.index)}
                      <span
                        className="rounded-full px-1.5 py-0.5 text-[10px] font-bold"
                        style={{ color, backgroundColor: `${color}16` }}
                      >
                        {PAIR_NAMES[t] ?? `Pair ${t + 1}`}
                      </span>
                    </p>
                    <p className="text-xs text-ink-2">
                      {lastTell
                        ? `Last tell: ${lastTell}`
                        : signaled
                          ? "Signaled this round"
                          : "No tell yet this round"}
                    </p>
                    {rules.strictSignalOnly && !signaled ? (
                      <p className="text-[11px] font-semibold text-danger-strong">
                        Strict rule: hasn&apos;t signaled yet
                      </p>
                    ) : null}
                  </div>
                  <Button
                    variant="danger"
                    size="md"
                    onClick={() => {
                      onAccuse(s.index);
                      onClose();
                    }}
                  >
                    Accuse
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Dialog>
  );
}

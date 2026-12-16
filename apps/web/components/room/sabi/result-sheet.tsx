"use client";

import type { SabiRules, SabiView } from "@gamehub/engine/sabi";
import type { SeatPublic } from "@gamehub/protocol";
import { Avatar } from "@gamehub/ui/data-display/avatar";
import { Button, buttonClasses } from "@gamehub/ui/forms/button";
import { Bot, Flame, ShieldAlert, Sparkles, Zap } from "lucide-react";
import Link from "next/link";
import { placeLabels } from "../places";
import { RematchLabel } from "../rematch-label";
import { ResultShell } from "../result-shell";
import { seatName } from "../rps/names";

function SeatFace({ seat }: { seat: SeatPublic | undefined }) {
  if (seat && !seat.userId) {
    return (
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-2">
        <Bot size={14} aria-hidden="true" />
      </span>
    );
  }
  return <Avatar username={seat?.name || "?"} image={seat?.avatar} size={28} />;
}

type Award = {
  label: string;
  seat: number;
  detail: string;
  icon: "mind" | "fast" | "streak" | "steal";
};

function computeAwards(view: SabiView): Award[] {
  const awards: Award[] = [];
  let bestAcc = -1;
  let bestAccSeat = -1;
  let bestFast = Number.POSITIVE_INFINITY;
  let bestFastSeat = -1;
  let bestStreak = 1;
  let bestStreakSeat = -1;
  let bestSteals = 0;
  let bestStealsSeat = -1;

  view.stats.forEach((st, seat) => {
    if (st.answered >= 2) {
      const acc = st.correct / st.answered;
      if (acc > bestAcc) {
        bestAcc = acc;
        bestAccSeat = seat;
      }
    }
    if (st.fastestMs !== null && st.fastestMs < bestFast) {
      bestFast = st.fastestMs;
      bestFastSeat = seat;
    }
    if (st.bestStreak > bestStreak) {
      bestStreak = st.bestStreak;
      bestStreakSeat = seat;
    }
    if (st.steals > bestSteals) {
      bestSteals = st.steals;
      bestStealsSeat = seat;
    }
  });

  if (bestAccSeat >= 0) {
    awards.push({
      label: "Sharpest Mind",
      seat: bestAccSeat,
      detail: `${Math.round(bestAcc * 100)}% accuracy`,
      icon: "mind",
    });
  }
  if (bestFastSeat >= 0) {
    awards.push({
      label: "Fastest Hands",
      seat: bestFastSeat,
      detail: `${(bestFast / 1000).toFixed(1)}s`,
      icon: "fast",
    });
  }
  if (bestStreakSeat >= 0) {
    awards.push({
      label: "Longest Streak",
      seat: bestStreakSeat,
      detail: `${bestStreak} in a row`,
      icon: "streak",
    });
  }
  if (bestStealsSeat >= 0) {
    awards.push({
      label: "Steal Master",
      seat: bestStealsSeat,
      detail: `${bestSteals} ${bestSteals === 1 ? "steal" : "steals"}`,
      icon: "steal",
    });
  }
  return awards.slice(0, 4);
}

export function SabiResult({
  view,
  rules,
  seats,
  me,
  onRematch,
}: {
  view: SabiView;
  rules: SabiRules;
  seats: SeatPublic[];
  me: number | null;
  onRematch: () => void;
}) {
  const places = view.places ?? [];
  const labels = placeLabels(places);
  const firstGroup = places[0] ?? [];
  const tied = firstGroup.length > 1;
  const winner = tied ? null : (firstGroup[0] ?? null);
  const awards = computeAwards(view);

  const sub =
    rules.mode === "elimination"
      ? "Last one standing"
      : rules.mode === "chain"
        ? "Pass the Mic champion"
        : rules.mode === "blitz"
          ? `${view.questionNum} Blitz questions completed`
          : `${view.questionNum} questions${rules.finalWager ? " + Final Wager" : ""}`;

  return (
    <ResultShell
      game="sabi"
      labelId="sabi-result"
      title={
        tied ? "It's a tie!" : winner === me ? "You sabi!" : `${seatName(seats, winner ?? 0)} won`
      }
      sub={sub}
      winner={winner}
      places={places}
      seats={seats}
    >
      <ol className="mt-4 divide-y divide-line">
        {places.flat().map((seat) => {
          const st = view.stats[seat];
          const isOut = view.eliminated.includes(seat);
          return (
            <li key={seat} className="flex items-center gap-3 py-2.5">
              <span className="w-8 text-sm font-bold text-ink-2">{labels.get(seat)}</span>
              <SeatFace seat={seats[seat]} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">
                  {seat === me ? "You" : seatName(seats, seat)}
                </p>
                <p className="text-xs text-ink-2">
                  {st ? `${st.correct}/${st.answered} right` : "0/0 right"}
                  {isOut ? " · Out" : ""}
                </p>
              </div>
              <span className="font-display text-base font-extrabold text-ink tabular-nums">
                {(view.scores[seat] ?? 0).toLocaleString()}
              </span>
            </li>
          );
        })}
      </ol>

      {awards.length > 0 ? (
        <div className="mt-4 grid grid-cols-2 gap-2">
          {awards.map((a) => (
            <div
              key={a.label}
              className="rounded-control border border-line bg-surface-2/80 px-3 py-2"
            >
              <p className="flex items-center gap-1 text-[11px] font-bold tracking-wide text-(--g) uppercase">
                {a.icon === "mind" ? (
                  <Sparkles size={12} aria-hidden="true" />
                ) : a.icon === "fast" ? (
                  <Zap size={12} aria-hidden="true" />
                ) : a.icon === "streak" ? (
                  <Flame size={12} aria-hidden="true" />
                ) : (
                  <ShieldAlert size={12} aria-hidden="true" />
                )}
                {a.label}
              </p>
              <p className="mt-0.5 truncate text-xs font-bold text-ink">
                {a.seat === me ? "You" : seatName(seats, a.seat)}
              </p>
              <p className="text-[11px] text-ink-2">{a.detail}</p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="mt-5 grid gap-2">
        {me !== null ? (
          <Button block onClick={onRematch}>
            <RematchLabel />
          </Button>
        ) : null}
        <Link href="/home" className={buttonClasses("ghost", "lg", "w-full")}>
          Back home
        </Link>
      </div>
    </ResultShell>
  );
}

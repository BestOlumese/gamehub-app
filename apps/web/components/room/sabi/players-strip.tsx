"use client";

import type { SabiRules, SabiView } from "@gamehub/engine/sabi";
import type { SeatPublic } from "@gamehub/protocol";
import { Avatar } from "@gamehub/ui/data-display/avatar";
import { Bot, Check, Crown, Flame, Heart } from "lucide-react";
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

/** Responsive horizontal scroll-snap scoreboard bar for 2–8 Sabi seats. */
export function SabiPlayersStrip({
  view,
  rules,
  seats,
  me,
}: {
  view: SabiView;
  rules: SabiRules;
  seats: SeatPublic[];
  me: number | null;
}) {
  const showHearts = rules.mode === "elimination" || rules.mode === "chain";
  const maxScore = Math.max(0, ...view.scores);
  const leaderSeats =
    maxScore > 0
      ? new Set(
          view.scores.map((sc, seat) => (sc === maxScore ? seat : -1)).filter((seat) => seat >= 0),
        )
      : new Set<number>();

  return (
    <div
      className="flex snap-x gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      aria-label="Scoreboard"
    >
      {view.order.map((seat) => {
        const score = view.scores[seat] ?? 0;
        const streak = view.streaks[seat] ?? 0;
        const lives = view.lives[seat] ?? 0;
        const isOut = view.eliminated.includes(seat);
        const isMe = seat === me;
        const isHot =
          !isOut &&
          ((view.phase === "question" && view.current?.hotSeat === seat) ||
            (view.phase === "pick_category" && view.pickSeat === seat));
        const isLocked =
          !isOut &&
          ((view.phase === "wager" && !!view.wagerLocked[seat]) ||
            (view.phase === "question" &&
              view.current?.hotSeat === null &&
              !!view.current?.done.includes(seat)));
        const isLeader = leaderSeats.has(seat) && !isOut;
        const name = isMe ? "You" : seatName(seats, seat).replace(/^@/, "");

        return (
          <div
            key={seat}
            className={`relative flex min-w-[126px] shrink-0 snap-start items-center gap-2 rounded-[16px] border px-2.5 py-2 transition-[border-color,background-color,box-shadow,opacity] duration-200 sm:min-w-[144px] sm:flex-1 ${
              isOut
                ? "border-line bg-surface/60 opacity-55"
                : isHot
                  ? "border-(--g) bg-surface shadow-sm ring-2 ring-(--g)/20"
                  : isMe
                    ? "border-line-edge bg-surface"
                    : "border-line bg-surface/90"
            }`}
          >
            <div className="relative shrink-0">
              <SeatFace seat={seats[seat]} />
              {isLeader ? (
                <span
                  title="Leader"
                  className="absolute -top-1.5 -right-1.5 grid size-4 place-items-center rounded-full bg-accent text-ink shadow-sm"
                >
                  <Crown size={10} fill="currentColor" aria-hidden="true" />
                </span>
              ) : null}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <span className="truncate text-xs font-bold text-ink">{name}</span>
                {isHot ? (
                  <span
                    className="size-1.5 shrink-0 rounded-full bg-(--g)"
                    aria-label="Active turn"
                  />
                ) : isLocked ? (
                  <span
                    className="grid size-4 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-strong"
                    title="Locked in"
                  >
                    <Check size={10} strokeWidth={3} aria-hidden="true" />
                  </span>
                ) : null}
              </div>

              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="font-display text-sm leading-none font-extrabold text-ink tabular-nums">
                  {score.toLocaleString()}
                </span>

                {rules.streaks && streak >= 2 && !isOut ? (
                  <span
                    className="inline-flex items-center gap-0.5 rounded-full bg-accent-soft px-1.5 py-0.5 text-[10px] leading-none font-bold text-ink"
                    title={`${streak} in a row`}
                  >
                    <Flame size={10} aria-hidden="true" />
                    {streak}
                  </span>
                ) : null}

                {showHearts ? (
                  isOut ? (
                    <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[10px] leading-none font-bold text-ink-2">
                      Out
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center gap-0.5"
                      aria-label={`${lives} lives left`}
                    >
                      {Array.from({ length: rules.lives }, (_, k) => (
                        <Heart
                          key={k}
                          size={10}
                          className={k < lives ? "fill-danger text-danger" : "text-line-edge"}
                          aria-hidden="true"
                        />
                      ))}
                    </span>
                  )
                ) : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

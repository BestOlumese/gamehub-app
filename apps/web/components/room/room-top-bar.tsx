"use client";

import { ChevronLeft, Eye } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useRoom } from "@/lib/room/store";

export function RoomTopBar({
  code,
  menu,
  back = { href: "/home", label: "Home" },
}: {
  code: string;
  menu: ReactNode;
  /** A tournament table goes back to its tournament. */
  back?: { href: string; label: string };
}) {
  const connection = useRoom((s) => s.connection);
  const watching = useRoom((s) => s.snap?.room.spectators ?? 0);
  const game = useRoom((s) => s.snap?.room.game);
  const live = connection === "open";
  return (
    <>
      <header className="flex h-14 items-center justify-between gap-2 border-b border-line bg-surface/95 px-2 backdrop-blur sm:px-4">
        <Link
          href={back.href}
          className="flex items-center gap-1 rounded-control px-2.5 py-1.5 text-sm font-semibold text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <ChevronLeft size={17} aria-hidden="true" /> {back.label}
        </Link>
        <div className="flex items-center gap-2 rounded-full border border-line bg-paper px-3 py-1 font-display text-sm font-bold tracking-[0.14em] text-ink tabular-nums">
          <span
            className={`size-2 rounded-full ${live ? "bg-brand" : "bg-accent"}`}
            role="img"
            aria-label={live ? "Connected" : "Reconnecting"}
          />
          {code}
          {watching ? (
            <span
              className="ml-0.5 inline-flex items-center gap-1 border-l border-line pl-2 text-xs font-semibold tracking-normal text-ink-2"
              aria-label={`${watching} watching`}
            >
              <Eye size={13} aria-hidden="true" />
              {watching}
            </span>
          ) : null}
        </div>
        {menu}
      </header>
      {/* Crisp game-colour hairline under the bar (woven strip until the game loads). */}
      <div aria-hidden="true" className={game ? `tone-${game} h-[3px] bg-(--g)` : "strip"} />
    </>
  );
}

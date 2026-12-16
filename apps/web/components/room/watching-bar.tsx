"use client";

import { Eye } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { GAME_NAMES } from "@/lib/game-meta";
import type { Snapshot } from "@/lib/room/store";

/** For people watching: whose game and which, and a way out. */
export function WatchingBar({ snap }: { snap: Snapshot }) {
  const who = useSearchParams().get("watch");
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 py-2 text-sm font-semibold backdrop-blur-sm">
      <span className="flex min-w-0 items-center gap-2 text-ink">
        <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-2">
          <Eye size={14} aria-hidden="true" />
        </span>
        <span className="truncate">
          Watching{who ? ` @${who}` : ""} · {GAME_NAMES[snap.room.game]}
        </span>
      </span>
      <Link
        href="/home"
        className="shrink-0 rounded-full border border-line bg-paper px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-line-edge hover:bg-surface-2"
      >
        Leave
      </Link>
    </div>
  );
}

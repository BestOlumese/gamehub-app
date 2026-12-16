"use client";

import { Avatar } from "@gamehub/ui/data-display/avatar";
import Link from "next/link";
import { usePresence } from "@/lib/presence/store";
import { statusText, watchHref } from "./friends-view";

/** Home: friends who are on now; tap one to watch their game (or see their profile). */
export function FriendsStrip() {
  const friends = usePresence((s) => s.friends);
  const statuses = usePresence((s) => s.statuses);
  const online = friends.filter((f) => statuses[f.id]?.online);
  if (!online.length) return null;
  return (
    <section aria-labelledby="fo-h" className="tile p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="fo-h" className="flex items-center gap-2 text-sm font-bold text-ink">
          <span className="size-2 rounded-full bg-brand" aria-hidden="true" />
          Friends online · {online.length}
        </h2>
        <Link href="/friends" className="text-xs font-semibold text-brand hover:underline">
          See all
        </Link>
      </div>
      <ul className="flex gap-2.5 overflow-x-auto pb-1">
        {online.map((f) => {
          const s = statuses[f.id];
          const inGame = !!s?.inGame;
          return (
            <li key={f.id} className="shrink-0">
              <Link
                href={watchHref(f, s) ?? `/u/${f.username}`}
                className="flex items-center gap-2.5 rounded-full border border-line bg-paper py-1.5 pr-3.5 pl-1.5 text-xs transition-colors hover:border-line-edge hover:bg-surface-2"
              >
                <span className="relative shrink-0">
                  <Avatar username={f.username} image={f.image} size={34} />
                  <span
                    className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-surface bg-brand"
                    aria-hidden="true"
                  />
                </span>
                <span className="min-w-0">
                  <span className="block max-w-28 truncate font-semibold text-ink">
                    @{f.username}
                  </span>
                  <span
                    className={`block max-w-28 truncate ${inGame ? "font-semibold text-brand-strong" : "text-ink-2"}`}
                  >
                    {statusText(s)}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

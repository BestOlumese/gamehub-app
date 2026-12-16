import { ArtImage } from "@/components/site/art-image";
import { games } from "@/lib/games";
import { isPlayable } from "@/lib/playable-games";
import { PlayWithFriendsButton } from "./play-with-friends-button";
import { QuickMatchButton } from "./quick-match-button";

/** Playable games first, then the ones still being built. */
export function GameGrid() {
  const ordered = [...games].sort(
    (a, b) => Number(isPlayable(b.slug)) - Number(isPlayable(a.slug)),
  );
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {ordered.map((g) => {
        const playable = isPlayable(g.slug);
        return (
          <li
            key={g.slug}
            className={`tone-${g.slug} tile tile-lift flex flex-col overflow-hidden ${playable ? "" : "opacity-70"}`}
          >
            <div className="relative flex h-34 items-center justify-center border-b border-line/70 bg-(--g-soft)">
              <span aria-hidden="true" className="pat absolute inset-0" />
              <ArtImage name={`game-${g.slug}`} className="relative h-24 w-auto" lazy />
              <span className="absolute top-3 right-3 rounded-full border border-line/80 bg-surface/92 px-2.5 py-0.5 text-xs font-semibold text-ink-2">
                {playable ? g.players : "Soon"}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-full bg-(--g)" aria-hidden="true" />
                <h3 className="font-display text-lg font-extrabold tracking-tight text-ink">
                  {g.name}
                </h3>
              </div>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-2">{g.blurb}</p>
              <div className="mt-4 border-t border-line/70 pt-4">
                {playable ? (
                  <div className="grid gap-2">
                    <PlayWithFriendsButton game={g.slug} />
                    <QuickMatchButton game={g.slug} />
                  </div>
                ) : (
                  <p className="text-sm text-ink-2">
                    We&apos;re building this table. It opens soon.
                  </p>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

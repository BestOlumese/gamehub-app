import { ArtImage } from "@/components/site/art-image";
import { games } from "@/lib/games";
import { isPlayable } from "@/lib/playable-games";
import { SectionHeading } from "./section-heading";

export function GamesSection() {
  return (
    <section
      id="games"
      aria-labelledby="games-heading"
      className="mx-auto max-w-content scroll-mt-20 px-4 py-16 sm:px-8 sm:py-24"
    >
      <SectionHeading
        id="games-heading"
        eyebrow="The games"
        title="Thirteen games, one table"
        lead="Every house rule you argue about is a toggle. Start on Naija Standard, then tune your room."
      />
      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((g) => (
          <li
            key={g.slug}
            className={`tone-${g.slug} tile tile-lift flex flex-col overflow-hidden`}
          >
            <div className="relative flex h-40 items-center justify-center border-b border-line/70 bg-(--g-soft)">
              <span aria-hidden="true" className="pat absolute inset-0" />
              <ArtImage name={`game-${g.slug}`} className="relative h-28 w-auto" lazy />
              <span className="absolute top-3 right-3 rounded-full border border-line/80 bg-surface/92 px-2.5 py-0.5 text-xs font-semibold text-ink-2">
                {isPlayable(g.slug) ? g.players : "Soon"}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-full bg-(--g)" aria-hidden="true" />
                <h3 className="font-display text-lg font-extrabold tracking-tight text-ink">
                  {g.name}
                </h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{g.blurb}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

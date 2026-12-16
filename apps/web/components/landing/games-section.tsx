import { ArtImage } from "@/components/site/art-image";
import { games } from "@/lib/games";
import { isPlayable } from "@/lib/playable-games";
import { SectionHeading } from "./section-heading";

export function GamesSection() {
  return (
    <section
      aria-labelledby="games-heading"
      className="mx-auto max-w-content px-4 py-16 sm:px-8 sm:py-20"
    >
      <SectionHeading
        id="games-heading"
        eyebrow="The games"
        title="Nine games, one table"
        lead="Every house rule you argue about is a toggle. Start on Naija Standard, then tune your room."
      />
      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((g) => (
          <li
            key={g.slug}
            className={`tone-${g.slug} tile tile-lift flex flex-col overflow-hidden`}
          >
            <div className="relative flex h-40 items-center justify-center border-b-4 border-(--g) bg-(--g-soft)">
              <span aria-hidden="true" className="pat absolute inset-0" />
              <ArtImage
                name={`game-${g.slug}`}
                className="relative h-32 w-auto drop-shadow-[0_4px_0_rgb(0_0_0/0.08)]"
                lazy
              />
              {!isPlayable(g.slug) ? (
                <span className="absolute top-3 right-3 rounded-full bg-surface px-2.5 py-0.5 text-xs font-bold">
                  Soon
                </span>
              ) : null}
            </div>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-xl font-extrabold tracking-tight">{g.name}</h3>
                <span className="shrink-0 rounded-full bg-(--g-soft) px-2.5 py-0.5 text-xs font-bold whitespace-nowrap text-(--g)">
                  {g.players}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{g.blurb}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

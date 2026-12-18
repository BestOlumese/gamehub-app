import { buttonClasses } from "@gamehub/ui/forms/button";
import Link from "next/link";
import { ArtImage } from "@/components/site/art-image";

export function Hero() {
  return (
    <section className="bg-surface">
      <div className="mx-auto grid max-w-content items-center gap-12 px-4 pt-10 pb-16 sm:px-8 lg:grid-cols-[1.02fr_1fr] lg:gap-14 lg:pt-16 lg:pb-24">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink-2">
            <span className="size-2 rounded-full bg-brand" aria-hidden="true" />
            Free forever · 14 multiplayer games · No download
          </p>
          <h1 className="mt-6 font-display text-4xl leading-[1.03] font-extrabold tracking-[-0.03em] text-ink sm:text-[60px]">
            Your games.
            <br />
            Your people.
            <br />
            <span className="text-brand">No wahala.</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-2">
            Whot, The Mole, Bingo, Master &amp; Scum, Jackpot, Ludo, Chess, Draft, Naija Plots,
            Football Draft and Sabi trivia — live in your browser. Open a room, drop the link in
            your WhatsApp group, and play straight away.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/signup" className={buttonClasses("primary", "lg", "sm:px-7")}>
              Play free
            </Link>
            <Link href="/join" className={buttonClasses("secondary", "lg", "sm:px-7")}>
              I have a room code
            </Link>
          </div>
          <dl className="mt-10 grid max-w-md grid-cols-3 divide-x divide-line border-t border-line pt-6">
            <div className="pr-4">
              <dt className="text-xs font-semibold text-ink-2">Live tables</dt>
              <dd className="mt-0.5 font-display text-xl font-extrabold text-ink tabular-nums">
                14 games
              </dd>
            </div>
            <div className="px-4">
              <dt className="text-xs font-semibold text-ink-2">Room size</dt>
              <dd className="mt-0.5 font-display text-xl font-extrabold text-ink tabular-nums">
                2–32
              </dd>
            </div>
            <div className="pl-4">
              <dt className="text-xs font-semibold text-ink-2">Install size</dt>
              <dd className="mt-0.5 font-display text-xl font-extrabold text-ink tabular-nums">
                0 MB
              </dd>
            </div>
          </dl>
        </div>

        <div className="overflow-hidden rounded-[24px] border border-line bg-surface shadow-lg">
          <div className="flex items-center justify-between gap-3 border-b border-line bg-paper px-5 py-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink-2">
              <span className="size-2 rounded-full bg-brand" aria-hidden="true" />
              Live table · 60 s disconnect hold
            </div>
            <span className="rounded-full border border-line bg-surface px-2.5 py-0.5 font-display text-xs font-bold tracking-[0.12em] text-ink tabular-nums">
              LAG84K
            </span>
          </div>
          <div className="relative bg-paper/70 px-6 py-8 sm:px-10 sm:py-10">
            <div
              className="absolute inset-0 bg-ankara opacity-35 [mask-image:radial-gradient(closest-side,black_55%,transparent)]"
              aria-hidden="true"
            />
            <ArtImage name="hero-table" className="relative mx-auto h-auto w-full max-w-[440px]" />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 border-t border-line bg-surface px-5 py-3.5 text-xs font-semibold text-ink-2">
            {[
              ["Whot", "tone-whot"],
              ["The Mole", "tone-mole"],
              ["Bingo", "tone-bingo"],
              ["Master & Scum", "tone-scum"],
              ["Jackpot", "tone-jackpot"],
              ["Ludo", "tone-ludo"],
              ["Naija Plots", "tone-plots"],
              ["Chess", "tone-chess"],
              ["Football Draft", "tone-football"],
              ["Sabi", "tone-sabi"],
            ].map(([name, tone]) => (
              <span
                key={name}
                className={`${tone} inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-1`}
              >
                <span className="size-2 rounded-full bg-(--g)" aria-hidden="true" />
                {name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
